// The status backend over a real loopback server (C5.1 to C5.10).
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { findingHash } from "./logic.mjs";
import { Store } from "./store.mjs";
import { sampleResult, snapshot, withServer } from "./support.mjs";

test("result_round_trips", () =>
  withServer(async ({ request }) => {
    // proves C5.9
    const posted = sampleResult({ clean: false, incident_note: "seq 42 changed" });
    const [status, stored] = await request("POST", "/result", posted);
    assert.equal(status, 200);
    const { notify, ...kept } = stored;
    assert.equal(notify, true);
    const expected = { ...posted, finding_hash: findingHash(posted.summary), notified: true };
    assert.deepEqual(kept, expected);
    const [, body] = await request("GET", "/status");
    assert.deepEqual(body.ledgers.acme.latest, expected);
    assert.equal(body.ledgers.acme.latest_note, "seq 42 changed");
  }));

test("oversized_result_rejected", () =>
  withServer(async ({ request, dir }) => {
    // proves C5.6
    const before = snapshot(dir);
    assert.equal(
      (await request("POST", "/result", sampleResult({ incident_note: "x".repeat(17000) })))[0],
      413,
    );
    assert.equal(
      (await request("POST", "/result", sampleResult({ incident_note: "y".repeat(4001) })))[0],
      413,
    );
    assert.deepEqual(snapshot(dir), before);
  }));

test("bad_ledger_name_rejected", () =>
  withServer(async ({ request, dir }) => {
    // proves C5.5
    const before = snapshot(dir);
    for (const name of ["", "Acme", "../etc", "-lead", "a".repeat(65), "has space"]) {
      assert.equal(
        (await request("POST", "/result", sampleResult({ ledger: name })))[0],
        400,
        name,
      );
    }
    assert.deepEqual(snapshot(dir), before);
  }));

test("missing or mistyped fields are rejected", () =>
  withServer(async ({ request, dir }) => {
    // proves C5.7
    const before = snapshot(dir);
    const missing = sampleResult();
    delete missing.clean;
    assert.equal((await request("POST", "/result", missing))[0], 400);
    assert.equal((await request("POST", "/result", sampleResult({ clean: "yes" })))[0], 400);
    assert.equal((await request("POST", "/result", "not json"))[0], 400);
    assert.deepEqual(snapshot(dir), before);
  }));

test("serves health, status and result, and 404 for anything else", () =>
  withServer(async ({ request }) => {
    // proves C5.1, C5.4
    assert.equal((await request("GET", "/health"))[0], 200);
    assert.deepEqual((await request("GET", "/status"))[1], { ledgers: {} });
    assert.equal((await request("POST", "/result", sampleResult()))[0], 200);
    assert.equal((await request("GET", "/nope"))[0], 404);
    const entry = (await request("GET", "/status"))[1].ledgers.acme;
    assert.deepEqual(Object.keys(entry).sort(), [
      "last_notified_hash",
      "latest",
      "latest_note",
      "results",
    ]);
    assert.equal(entry.last_notified_hash, null);
    assert.equal(entry.results.length, 1);
  }));

test("answers the paths the Crew proxy forwards (/api/{path})", () =>
  withServer(async ({ request }) => {
    // the gateway maps /apps/kyrbeis-crew/api/{path} to /api/{path} on the backend
    assert.deepEqual((await request("GET", "/api/status"))[1], { ledgers: {} });
    assert.equal((await request("POST", "/api/result", sampleResult()))[0], 200);
    assert.equal((await request("GET", "/api/status"))[1].ledgers.acme.results.length, 1);
  }));

test("never touches a settings file that sits beside the results", () => {
  // Crew keeps the app settings in data/config.json, the same folder as the results.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kyrbeis-crew-"));
  const settings = path.join(dir, "config.json");
  fs.writeFileSync(settings, '{"ledgers":["acme"]}');
  const store = new Store(dir);
  store.post(sampleResult());
  new Store(dir);
  assert.equal(fs.readFileSync(settings, "utf8"), '{"ledgers":["acme"]}');
  assert.ok(fs.existsSync(path.join(dir, "acme.results.json")));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("lists the configured ledgers from the Crew settings file", () =>
  withServer(async ({ request, dir }) => {
    fs.writeFileSync(path.join(dir, "config.json"), '{"ledgers":["acme","Bad Name","b-2"]}');
    // only valid ledger names are passed on
    assert.deepEqual((await request("GET", "/api/ledgers"))[1], { ledgers: ["acme", "b-2"] });
    fs.rmSync(path.join(dir, "config.json"));
    assert.deepEqual((await request("GET", "/api/ledgers"))[1], { ledgers: [] });
  }));

test("the backend hashes the findings and says when to alert, once per new set", () =>
  withServer(async ({ request }) => {
    const finding = { kind: "revision_altered", seq: 42 };
    const post = (summary) => {
      const r = sampleResult({ clean: summary.length === 0, summary });
      delete r.finding_hash;
      return request("POST", "/api/result", r);
    };
    const [, first] = await post([finding]);
    assert.equal(first.notify, true);
    assert.match(first.finding_hash, /^[0-9a-f]{64}$/);
    assert.equal((await post([finding]))[1].notify, false); // same set: recorded, no alert
    assert.equal((await post([finding, { kind: "revision_missing", seq: 7 }]))[1].notify, true);
    assert.equal((await post([]))[1].notify, false); // clean never alerts
  }));

test("refuses results a web page could send: no JSON type, a browser Origin", () =>
  withServer(async ({ request }) => {
    const r = sampleResult();
    assert.equal(
      (await request("POST", "/api/result", r, { "content-type": "text/plain" }))[0],
      415,
    );
    const origin = { "content-type": "application/json", origin: "https://evil.example" };
    assert.equal((await request("POST", "/api/result", r, origin))[0], 403);
    assert.deepEqual((await request("GET", "/api/status"))[1].ledgers, {});
  }));

test("ignores a finding hash sent by the caller", () =>
  withServer(async ({ request }) => {
    const summary = [{ kind: "revision_altered", seq: 42 }];
    const [, first] = await request("POST", "/api/result", sampleResult({ clean: false, summary }));
    const forged = sampleResult({ clean: false, summary, finding_hash: "a".repeat(64) });
    const [, second] = await request("POST", "/api/result", forged);
    assert.equal(second.finding_hash, first.finding_hash);
    assert.equal(second.notify, false);
  }));

test("binds loopback only", () =>
  withServer(async ({ server }) => {
    // proves C5.8
    assert.equal(server.address().address, "127.0.0.1");
  }));

test("a corrupt ledger file is set aside, never trusted", () => {
  // proves C5.10
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kyrbeis-crew-"));
  fs.writeFileSync(path.join(dir, "acme.results.json"), "{not json");
  const store = new Store(dir);
  assert.deepEqual(store.status(), { ledgers: {} });
  const kept = fs.readdirSync(dir).filter((n) => n.startsWith("acme.results.json.bad-"));
  assert.deepEqual(
    kept.map((n) => fs.readFileSync(path.join(dir, n), "utf8")),
    ["{not json"],
  );
  assert.equal(fs.existsSync(path.join(dir, "acme.results.json")), false);
  fs.rmSync(dir, { recursive: true, force: true });
});
