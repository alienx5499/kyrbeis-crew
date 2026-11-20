import fc from "fast-check";
import { describe, it } from "vitest";
import type { CheckResult } from "./support/fixtures";
import { loadCardState, loadStripCells } from "./support/load";

const RUNS = 256;

const isoTime = fc
  .integer({ min: Date.UTC(2020, 0, 1), max: Date.UTC(2035, 11, 31) })
  .map((ms) => new Date(ms).toISOString());

const ledger = fc.stringMatching(/^[a-z0-9][a-z0-9_-]{0,20}$/);
const finding = fc.record({
  kind: fc.constantFrom("revision_hash_mismatch", "missing"),
  seq: fc.nat(),
});
const hex = fc.stringMatching(/^[0-9a-f]{64}$/);

const cleanArb: fc.Arbitrary<CheckResult> = fc.record({
  ledger,
  checked_at: isoTime,
  clean: fc.constant(true),
  finding_hash: hex,
  summary: fc.constant([]),
});

const findingArb: fc.Arbitrary<CheckResult> = fc.record({
  ledger,
  checked_at: isoTime,
  clean: fc.constant(false),
  finding_hash: hex,
  summary: fc.array(finding, { minLength: 1, maxLength: 5 }),
});

const anyResult = fc.oneof(cleanArb, findingArb);

describe("Feature: night-auditor, Property 8: Card text follows the latest result", () => {
  // proves C6.2
  // proves C6.3
  it("renders intact or the first finding seq", async () => {
    const cardState = await loadCardState();
    fc.assert(
      fc.property(anyResult, (r) => {
        const card = cardState(r);
        if (r.clean) {
          return (
            card.tone === "green" && card.text === `Intact, checked ${r.checked_at.slice(11, 16)}`
          );
        }
        return (
          card.tone === "red" && card.text === `Changed without a record: seq ${r.summary[0]?.seq}`
        );
      }),
      { numRuns: RUNS },
    );
  });
});

describe("Feature: night-auditor, Property 9: Strip has 48 cells", () => {
  // proves C6.4
  it("returns 48 cells, newest first, with the rest empty", async () => {
    const stripCells = await loadStripCells();
    fc.assert(
      fc.property(fc.array(anyResult, { maxLength: 100 }), (results) => {
        const cells = stripCells(results);
        if (cells.length !== 48) return false;
        const kept = Math.min(results.length, 48);
        for (let i = 0; i < kept; i++) {
          const src = results[results.length - 1 - i] as CheckResult;
          if (cells[i]?.kind !== (src.clean ? "clean" : "finding")) return false;
        }
        return cells.slice(kept).every((c) => c.kind === "empty");
      }),
      { numRuns: RUNS },
    );
  });
});
