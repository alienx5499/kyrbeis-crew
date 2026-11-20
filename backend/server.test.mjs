// The status backend over a real loopback server (C5.1 to C5.10).
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { Store } from "./store.mjs";
import { sampleResult, snapshot, withServer } from "./support.mjs";

test("result_round_trips", () =>
  withServer(async ({ request }) => {
    // proves C5.9
    const posted = sampleResult({ clean: false, incident_note: "seq 42 changed" });
    const [status, stored] = await request("POST", "/result", posted);
    assert.equal(status, 200);
    assert.deepEqual(stored, posted);
    const [, body] = await request("GET", "/status");
    assert.deepEqual(body.ledgers.acme.latest, posted);
    assert.equal(body.ledgers.acme.latest_note, "seq 42 changed");
  }));

test("oversized_result_rejected", () =>
  withServer(async ({ request, dir }) => {
    // proves C5.6
    const before = snapshot(dir);
    assert.equal((await request("POST", "/result", sampleResult({ incident_note: "x".repeat(17000) })))[0], 413);
    assert.equal((await request("POST", "/result", sampleResult({ incident_note: "y".repeat(4001) })))[0], 413);
    assert.deepEqual(snapshot(dir), before);
  }));

test("bad_ledger_name_rejected", () =>
  withServer(async ({ request, dir }) => {
    // proves C5.5
    const before = snapshot(dir);
    for (const name of ["", "Acme", "../etc", "-lead", "a".repeat(65), "has space"]) {
      assert.equal((await request("POST", "/result", sampleResult({ ledger: name })))[0], 400, name);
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
    assert.deepEqual(Object.keys(entry).sort(), ["last_notified_hash", "latest", "latest_note", "results"]);
    assert.equal(entry.last_notified_hash, null);
    assert.equal(entry.results.length, 1);
  }));

test("binds loopback only", () =>
  withServer(async ({ server }) => {
    // proves C5.8
    assert.equal(server.address().address, "127.0.0.1");
  }));

test("a corrupt ledger file is set aside, never trusted", () => {
  // proves C5.10
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kyrbeis-crew-"));
  fs.writeFileSync(path.join(dir, "acme.json"), "{not json");
  const store = new Store(dir);
  assert.deepEqual(store.status(), { ledgers: {} });
  const kept = fs.readdirSync(dir).filter((n) => n.startsWith("acme.json.bad-"));
  assert.deepEqual(kept.map((n) => fs.readFileSync(path.join(dir, n), "utf8")), ["{not json"]);
  assert.equal(fs.existsSync(path.join(dir, "acme.json")), false);
  fs.rmSync(dir, { recursive: true, force: true });
});
