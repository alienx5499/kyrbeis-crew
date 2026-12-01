import { isIncomplete } from "./cardState";
import type { CheckResult } from "./types";

export const STRIP_SIZE = 48;

export type Cell = { kind: "clean" | "incomplete" | "finding" | "empty"; checked_at?: string };

/** 48 cells, newest check first. Results are stored oldest first; missing checks are empty. */
export function stripCells(results: CheckResult[]): Cell[] {
  const cells: Cell[] = [];
  for (let i = results.length - 1; i >= 0 && cells.length < STRIP_SIZE; i--) {
    const r = results[i] as CheckResult;
    cells.push({
      kind: isIncomplete(r) ? "incomplete" : r.clean ? "clean" : "finding",
      checked_at: r.checked_at,
    });
  }
  while (cells.length < STRIP_SIZE) cells.push({ kind: "empty" });
  return cells;
}
