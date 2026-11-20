import type { CheckResult } from "./types";

export type CardState = { tone: "green" | "red"; text: string };

/** Card tone and text for a ledger's latest result. The time is the UTC HH:MM of checked_at. */
export function cardState(result: CheckResult): CardState {
  if (result.clean) {
    return { tone: "green", text: `Intact, checked ${result.checked_at.slice(11, 16)}` };
  }
  return { tone: "red", text: `Changed without a record: seq ${result.summary[0]?.seq}` };
}
