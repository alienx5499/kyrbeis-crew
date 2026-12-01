// Store and decision properties (C3.3, C3.5 to C3.8, C5.2, C5.3, C5.9, C5.10).
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import fc from "fast-check";
import { decide, findingHash, incidentNote } from "./logic.mjs";
import { Store } from "./store.mjs";
import { sampleResult } from "./support.mjs";

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), "kyrbeis-crew-"));
const hex = (min, max = min) =>
  fc.string({ unit: fc.constantFrom(..."0123456789abcdef"), minLength: min, maxLength: max });
const ledger = fc.stringMatching(/^[a-z0-9][a-z0-9_-]{0,12}$/);
const finding = fc.record({
  ledger,
  kind: fc.constantFrom("revision_altered", "revision_missing", "digest_mismatch"),
  seq: fc.nat(100000),
  expected: hex(8),
  actual: hex(8),
});

test("property: keeps exactly the newest 48 results per ledger, also after a restart", () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 120 }), (n) => {
      const dir = tempDir();
      const store = new Store(dir);
      for (let i = 0; i < n; i++) store.post(sampleResult({ checked_at: `t${i}` }));
      const reopened = new Store(dir).status().ledgers.acme.results.map((r) => r.checked_at);
      const want = Array.from({ length: n }, (_, i) => `t${i}`).slice(-48);
      fs.rmSync(dir, { recursive: true, force: true });
      assert.deepEqual(reopened, want);
    }),
    { numRuns: 40 },
  );
});

test("property: the last notified hash moves only on a notified result", () => {
  fc.assert(
    fc.property(
      fc.array(fc.tuple(fc.boolean(), hex(4)), { minLength: 1, maxLength: 20 }),
      (posts) => {
        const dir = tempDir();
        const store = new Store(dir);
        let expected = null;
        for (const [notified, hash] of posts) {
          store.post(sampleResult({ finding_hash: hash, notified }));
          if (notified) expected = hash;
        }
        const got = store.status().ledgers.acme.last_notified_hash;
        fs.rmSync(dir, { recursive: true, force: true });
        assert.equal(got, expected);
      },
    ),
    { numRuns: 60 },
  );
});

test("property: notifies only on findings with a new hash", () => {
  fc.assert(
    fc.property(
      fc.boolean(),
      hex(0, 8),
      fc.option(hex(0, 8), { nil: null }),
      (clean, hash, last) => {
        const verdict = decide({ clean, finding_hash: hash }, last);
        assert.equal(verdict, !clean && hash !== last ? "notify" : "record");
      },
    ),
  );
});

test("property: the finding hash ignores order and tells different sets apart", () => {
  fc.assert(
    fc.property(
      fc.uniqueArray(finding, { minLength: 1, maxLength: 6, selector: (f) => JSON.stringify(f) }),
      (fs1) => {
        assert.equal(findingHash(fs1), findingHash([...fs1].reverse()));
        if (fs1.length > 1) assert.notEqual(findingHash(fs1), findingHash(fs1.slice(1)));
      },
    ),
  );
});

test("property: an incident note names every fact a reader needs", () => {
  fc.assert(
    fc.property(finding, fc.constantFrom("pending", "confirmed", "none"), (f, anchor) => {
      const note = incidentNote(f, anchor);
      for (const part of [f.ledger, f.kind, String(f.seq), f.expected, f.actual, anchor]) {
        assert.ok(note.includes(part), part);
      }
    }),
  );
});
