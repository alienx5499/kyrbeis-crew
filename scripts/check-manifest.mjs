// Checks app.json against the Crew manifest reference (kiro.dev/docs/crew/apps/manifest/):
// documented fields only, required fields present, kebab-case name, semver version, every path
// relative, inside the app and present, crons with exactly one of every/cron_expr, ui pages with a
// route and a label, a known backend type. Prints one line per error; exits 1 on any error.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const REQUIRED = ["name", "version", "displayName", "description"];
const DOCUMENTED = new Set([
  ...REQUIRED,
  ...["author", "license", "minKiroCrewVersion", "tags", "jobFamilies"],
  ...["agents", "skills", "sops", "mcpServers"],
  ...["repo", "iconPath", "screenshots", "highlights"],
  ...["heroImage", "heroImageDark", "heroImageDetail", "heroImageDetailDark"],
  ...["crons", "ui", "backend", "permissions", "contributes", "setup", "dependencies"],
  ...["platform", "openCommand"],
]);
// `silent` is read by the Crew cron bridge (KiroCrew bridges_crons.py) though the reference omits it.
const CRON_FIELDS = new Set([
  "name",
  "every",
  "cron_expr",
  "message",
  "agent",
  "enabled",
  "silent",
]);
const BACKEND_TYPES = new Set(["", "python", "asgi", "node", "exec"]);
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

function pathErrors(label, value, root) {
  if (typeof value !== "string" || value === "")
    return [`${label}: path must be a non-empty string`];
  const full = path.resolve(root, value);
  if (path.isAbsolute(value) || !full.startsWith(path.resolve(root) + path.sep)) {
    return [`${label}: path must stay inside the app (${value})`];
  }
  return fs.existsSync(full) ? [] : [`${label}: not found (${value})`];
}

/** Every problem with `manifest` as plain sentences; empty when it is clean. */
export function checkManifest(manifest, root) {
  const errors = [];
  for (const key of Object.keys(manifest)) {
    if (!DOCUMENTED.has(key)) errors.push(`unknown field: ${key}`);
  }
  for (const key of REQUIRED) {
    if (typeof manifest[key] !== "string" || manifest[key] === "")
      errors.push(`missing field: ${key}`);
  }
  if (typeof manifest.name === "string" && !KEBAB.test(manifest.name))
    errors.push("name must be kebab-case");
  if (typeof manifest.version === "string" && !SEMVER.test(manifest.version))
    errors.push("version must be semver");
  for (const key of ["agents", "skills", "sops", "screenshots"]) {
    (manifest[key] ?? []).forEach((p, i) => {
      errors.push(...pathErrors(`${key}[${i}]`, p, root));
    });
  }
  if (manifest.iconPath !== undefined)
    errors.push(...pathErrors("iconPath", manifest.iconPath, root));
  for (const [i, cron] of (manifest.crons ?? []).entries()) {
    for (const key of Object.keys(cron))
      if (!CRON_FIELDS.has(key)) errors.push(`crons[${i}]: unknown field ${key}`);
    if ("every" in cron === "cron_expr" in cron)
      errors.push(`crons[${i}]: needs exactly one of every, cron_expr`);
    if ("enabled" in cron && typeof cron.enabled !== "boolean")
      errors.push(`crons[${i}]: enabled must be a boolean`);
  }
  // Crew serves UI bundles from the app's ui/ folder, so ui paths are relative to it.
  const ui = manifest.ui ?? {};
  const uiRoot = path.join(root, "ui");
  if (ui.entry !== undefined) errors.push(...pathErrors("ui.entry", ui.entry, uiRoot));
  for (const [i, page] of (ui.pages ?? []).entries()) {
    if (!page.route || !page.label) errors.push(`ui.pages[${i}]: needs route and label`);
    if (page.entryPoint !== undefined)
      errors.push(...pathErrors(`ui.pages[${i}].entryPoint`, page.entryPoint, uiRoot));
  }
  const backend = manifest.backend;
  if (backend !== undefined) {
    if (!BACKEND_TYPES.has(backend.type ?? ""))
      errors.push(`backend.type: unknown ${backend.type}`);
    if (backend.entryPoint !== undefined)
      errors.push(...pathErrors("backend.entryPoint", backend.entryPoint, root));
  }
  return errors;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = process.argv[2] ?? "app.json";
  const errors = checkManifest(
    JSON.parse(fs.readFileSync(file, "utf8")),
    path.dirname(path.resolve(file)),
  );
  for (const e of errors) console.log(e);
  process.exit(errors.length === 0 ? 0 : 1);
}
