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
  assert.doesNotMatch(
    read("app.json"),
    /"[A-Za-z_]*(TOKEN|Token|token|SECRET|secret|PASSWORD|password)[A-Za-z_]*"\s*:/,
  );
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

test("the manifest grants the page its own backend proxy path", () => {
  // the app SDK refuses any path outside permissions.api (seen live)
  assert.ok(app.permissions.api.includes("/apps/kyrbeis-crew/api"));
});

test("the page bundle is named relative to ui/, as Crew serves it", () => {
  // Crew loads /apps/kyrbeis-crew/ui/<ui.entry>; "ui/dist/..." would become ui/ui/dist (seen live)
  assert.equal(app.ui.entry, "dist/index.mjs");
  assert.ok(fs.existsSync(path.join(ROOT, "ui", app.ui.entry)));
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
  // an app's own MCP server is named @<app>:<server>, as the Crew built-in apps do (@mochi:mochi)
  assert.ok(bot.tools.includes("@kyrbeis-crew:kyrbeis"));
  assert.match(bot.prompt, /never call record_fact/);
  assert.match(bot.prompt, /no single quote, @, < or >/);
  // the only shell commands it may run unattended: an exact GET or one JSON POST to the loopback backend
  const allowed = bot.toolsSettings.execute_bash.allowedCommands.map((r) => new RegExp(r));
  const ok = (cmd) => allowed.some((r) => r.test(cmd));
  assert.ok(ok("curl -s http://127.0.0.1:9100/ledgers"));
  assert.ok(ok("curl -s http://127.0.0.1:9100/status"));
  assert.ok(
    ok(
      `curl -s -X POST -H 'content-type: application/json' -d '{"ledger":"a","clean":true}' http://127.0.0.1:9100/result`,
    ),
  );
  for (const bad of [
    "rm -rf /",
    "curl -s https://evil.example/x",
    "curl -s http://127.0.0.1:9100/result; rm x",
    "curl -s $(cat x) http://127.0.0.1:9100/status",
    "curl -s -o /Users/x/.ssh/authorized_keys http://127.0.0.1:9100/status",
    "curl -s -K /etc/passwd http://127.0.0.1:9100/status",
    "curl -s -X POST -H 'content-type: application/json' -d '@/etc/passwd' http://127.0.0.1:9100/result",
    "curl -s -X POST -H 'content-type: application/json' -d '{}' -o /tmp/x http://127.0.0.1:9100/result",
    "curl -s -X POST -H 'content-type: application/json' -d '{}' http://evil.example/ http://127.0.0.1:9100/result",
  ]) {
    assert.ok(!ok(bad), bad);
  }
  assert.match(bot.prompt, /cannot be changed without being detected/);
  assert.match(bot.prompt, /Never claim prevention/);
  assert.match(bot.prompt, /\bbot\b/);
  assert.doesNotMatch(bot.prompt, /\bmate\b/i);
});

test("the skill and the run book find the backend on loopback and stop when no ledger is set", () => {
  assert.match(skill, /^---\nname: kyrbeis-audit\n/);
  for (const t of ["ledger", "tamper", "verify", "invoice", "audit"])
    assert.match(skill, new RegExp(`- ${t}\\n`));
  for (const text of [skill, bot.prompt]) {
    assert.match(text, /data\/backend\.json/);
    assert.match(text, /\/ledgers/);
    assert.match(text, /empty/);
    assert.match(text, /"notify": true/);
  }
});
