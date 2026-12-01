// The manifest check (C1.8 to C1.10) and the real app.json against it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import fc from "fast-check";
import { checkManifest } from "../scripts/check-manifest.mjs";

const ROOT = path.join(import.meta.dirname, "..");
const app = () => JSON.parse(fs.readFileSync(path.join(ROOT, "app.json"), "utf8"));

test("the real manifest is clean, through the function and the command line", () => {
  assert.deepEqual(checkManifest(app(), ROOT), []);
  const run = spawnSync(process.execPath, ["scripts/check-manifest.mjs", "app.json"], {
    cwd: ROOT,
  });
  assert.equal(run.status, 0, String(run.stdout));
});

test("property: an unknown top-level field is named", () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[a-z]{3,12}$/), (word) => {
      const field = `x${word}`; // the reference has no field starting with "x"
      assert.deepEqual(checkManifest({ ...app(), [field]: 1 }, ROOT), [`unknown field: ${field}`]);
    }),
    { numRuns: 256 },
  );
  assert.deepEqual(checkManifest({ ...app(), iconUrl: "x" }, ROOT), ["unknown field: iconUrl"]);
});

test("rejects a missing path, a path outside the app and a bad version", () => {
  assert.match(checkManifest({ ...app(), agents: ["agents/nope.json"] }, ROOT).join(), /not found/);
  assert.match(checkManifest({ ...app(), iconPath: "/etc/passwd" }, ROOT).join(), /inside the app/);
  assert.match(checkManifest({ ...app(), iconPath: "../x.png" }, ROOT).join(), /inside the app/);
  assert.match(checkManifest({ ...app(), version: "1.0" }, ROOT).join(), /semver/);
  assert.match(checkManifest({ ...app(), name: "Kyrbeis_Crew" }, ROOT).join(), /kebab/);
});

test("checks crons, pages and the backend type against the reference", () => {
  const m = app();
  const cron = { ...m.crons[0], cron_expr: "0 * * * *" };
  assert.match(
    checkManifest({ ...m, crons: [cron] }, ROOT).join(),
    /exactly one of every, cron_expr/,
  );
  assert.match(
    checkManifest({ ...m, ui: { pages: [{ route: "/x" }] } }, ROOT).join(),
    /route and label/,
  );
  assert.match(
    checkManifest({ ...m, backend: { ...m.backend, type: "deno" } }, ROOT).join(),
    /backend.type/,
  );
});

test("the check never changes the manifest", () => {
  const m = app();
  const copy = structuredClone(m);
  checkManifest(m, ROOT);
  assert.deepEqual(m, copy);
});
