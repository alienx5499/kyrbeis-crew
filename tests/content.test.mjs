// What the manifest, bot, skill and cron promise (C1 to C4).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = path.join(import.meta.dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const app = JSON.parse(read("app.json"));
const bot = JSON.parse(read("agents/kyrbeis-auditor.json"));
const skill = read("skills/kyrbeis-audit/SKILL.md");

test("the manifest names the app, its bot, its skill and a read-only MCP server", () => {
  assert.equal(app.name, "kyrbeis-crew");
  assert.equal(app.version, "0.1.0");
  assert.equal(app.minKiroCrewVersion, "0.12.2");
  assert.deepEqual(app.agents, ["agents/kyrbeis-auditor.json"]);
  assert.deepEqual(app.skills, ["skills/kyrbeis-audit"]);
  assert.deepEqual(Object.keys(app.mcpServers.kyrbeis.env), ["KYRBEIS_API_URL"]);
  assert.doesNotMatch(read("app.json"), /"[A-Za-z_]*(TOKEN|Token|token|SECRET|secret|PASSWORD|password)[A-Za-z_]*"\s*:/);
  assert.deepEqual(Object.keys(app.permissions).sort(), ["api", "cron"]);
});

test("the cron runs the bot every six hours, paused until the ledgers are set", () => {
  const [cron] = app.crons;
  assert.equal(cron.name, "kyrbeis-verify");
  assert.equal(cron.every, 21600);
  assert.equal(cron.agent, "kyrbeis-auditor");
  assert.equal(cron.enabled, false);
  assert.match(cron.message, /kyrbeis-audit/);
});

test("the backend is the Node status server Crew proxies", () => {
  assert.equal(app.backend.type, "node");
  assert.equal(app.backend.entryPoint, "backend/server.mjs");
  assert.equal(app.backend.routes, "/api/apps/kyrbeis-crew");
});

test("the bot is read-only and keeps the wording rules", () => {
  assert.equal(bot.name, "kyrbeis-auditor");
  assert.equal(bot.model, "auto");
  assert.ok(bot.tools.includes("@kirocrew-core"));
  for (const t of ["history", "head", "verify", "get_digest", "prove"]) assert.ok(bot.tools.includes(`kyrbeis.${t}`), t);
  assert.ok(!bot.tools.some((t) => t.includes("record_fact")));
  assert.match(bot.prompt, /cannot be changed without being detected/);
  assert.match(bot.prompt, /Never claim prevention/);
  assert.match(bot.prompt, /\bbot\b/);
  assert.doesNotMatch(bot.prompt, /\bmate\b/i);
});

test("the skill reads the ledger list, stops when it is empty, and reaches the backend through the proxy", () => {
  assert.match(skill, /^---\nname: kyrbeis-audit\n/);
  for (const t of ["ledger", "tamper", "verify", "invoice", "audit"]) assert.match(skill, new RegExp(`- ${t}\\n`));
  assert.match(skill, /app config of kyrbeis-crew/);
  assert.match(skill, /lists no ledger, finish now/);
  assert.match(skill, /\/apps\/kyrbeis-crew\/api\//);
  assert.doesNotMatch(skill, /backend\.json/);
});
