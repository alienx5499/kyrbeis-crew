import { isIncomplete, type Tone } from "./cardState";
import type { LedgerStatus } from "./types";

export type Verdict = { tone: Tone | "neutral"; text: string };

/** One sentence for the whole page: a finding first, then an unfinished check, then intact. */
export function verdict(ledgers: LedgerStatus[]): Verdict {
  const latest = ledgers.flatMap((s) => (s.latest ? [s.latest] : []));
  const n = ledgers.length;
  if (latest.length === 0) return { tone: "neutral", text: "No ledger checked yet" };
  const changed = latest.filter((r) => !r.clean).length;
  if (changed > 0)
    return { tone: "red", text: `${changed} of ${n} ledgers changed without a record` };
  const unfinished = latest.filter(isIncomplete).length;
  if (unfinished > 0)
    return { tone: "amber", text: `${unfinished} of ${n} checks could not finish` };
  return { tone: "green", text: n === 1 ? "Ledger intact" : `All ${n} ledgers intact` };
}
