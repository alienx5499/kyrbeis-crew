// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api } from "./support/app-sdk";
import { cleanResult, findingResult } from "./support/fixtures";
import { loadPage, loadStripCells } from "./support/load";

beforeEach(() => api.get.mockReset());
afterEach(cleanup);

async function mount() {
  const StatusPage = await loadPage();
  return render(<StatusPage />);
}

describe("check strip", () => {
  // proves C6.4
  it("strip_has_48_cells", async () => {
    const stripCells = await loadStripCells();
    expect(stripCells([])).toHaveLength(48);
    expect(stripCells([cleanResult("acme")])).toHaveLength(48);
    expect(stripCells(Array.from({ length: 60 }, () => cleanResult("acme")))).toHaveLength(48);
  });

  // proves C6.4
  it("marks missing checks as empty and puts the newest check first", async () => {
    const stripCells = await loadStripCells();
    const cells = stripCells([cleanResult("acme"), findingResult("acme", 5)]);
    expect(cells[0]?.kind).toBe("finding");
    expect(cells[1]?.kind).toBe("clean");
    expect(cells.slice(2).every((c) => c.kind === "empty")).toBe(true);
  });

  // proves C6.4
  it("renders exactly 48 cells inside each ledger card", async () => {
    const a = cleanResult("acme");
    const b = findingResult("beta", 9);
    api.get.mockResolvedValue({
      ledgers: {
        acme: { latest: a, results: [a], latest_note: null, last_notified_hash: null },
        beta: { latest: b, results: [b], latest_note: null, last_notified_hash: null },
      },
    });
    await mount();
    const cards = await screen.findAllByTestId("ledger-card");
    for (const card of cards) {
      expect(within(card).getAllByTestId("strip-cell")).toHaveLength(48);
    }
  });
});
