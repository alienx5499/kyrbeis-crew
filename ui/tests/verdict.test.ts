// The page verdict and the honest card state for a run that could not finish.
import { expect, it } from "vitest";
import { cardState } from "../src/cardState";
import type { LedgerStatus } from "../src/types";
import { verdict } from "../src/verdict";
import { cleanResult, findingResult, statusBody } from "./support/fixtures";

const ledgers = (results: Parameters<typeof statusBody>[0]) =>
  Object.values(statusBody(results).ledgers) as LedgerStatus[];
const incomplete = (ledger: string) => ({
  ...cleanResult(ledger),
  incident_note: "incomplete: header source down",
});

it("says no ledger was checked yet", () => {
  expect(verdict([])).toEqual({ tone: "neutral", text: "No ledger checked yet" });
});

it("calls every ledger intact only when every latest check is clean and complete", () => {
  expect(verdict(ledgers([cleanResult("a")]))).toEqual({ tone: "green", text: "Ledger intact" });
  expect(verdict(ledgers([cleanResult("a"), cleanResult("b")]))).toEqual({
    tone: "green",
    text: "All 2 ledgers intact",
  });
});

it("puts a finding ahead of an incomplete check", () => {
  const v = verdict(ledgers([findingResult("a", 42), incomplete("b"), cleanResult("c")]));
  expect(v).toEqual({ tone: "red", text: "1 of 3 ledgers changed without a record" });
});

it("never calls an incomplete check intact", () => {
  expect(verdict(ledgers([incomplete("a"), cleanResult("b")]))).toEqual({
    tone: "amber",
    text: "1 of 2 checks could not finish",
  });
  expect(cardState(incomplete("a"))).toEqual({ tone: "amber", text: "Incomplete, checked 02:07" });
});

it("marks an incomplete check in the strip, not as clean", async () => {
  const { stripCells } = await import("../src/stripCells");
  expect(
    stripCells([cleanResult("a"), incomplete("a")])
      .slice(0, 2)
      .map((c) => c.kind),
  ).toEqual(["incomplete", "clean"]);
});
