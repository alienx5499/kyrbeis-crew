import type { CheckResult } from "./types";

export type Tone = "green" | "amber" | "red";
export type CardState = { tone: Tone; text: string };

/** A clean result whose note starts "incomplete" had checks that could not run: never intact. */
export const isIncomplete = (result: CheckResult) =>
  result.clean && (result.incident_note ?? "").startsWith("incomplete");

/** Card tone and text for a ledger's latest result. The time is the UTC HH:MM of checked_at. */
export function cardState(result: CheckResult): CardState {
  const time = result.checked_at.slice(11, 16);
  if (isIncomplete(result)) return { tone: "amber", text: `Incomplete, checked ${time}` };
  if (result.clean) return { tone: "green", text: `Intact, checked ${time}` };
  return { tone: "red", text: `Changed without a record: seq ${result.summary[0]?.seq}` };
}
