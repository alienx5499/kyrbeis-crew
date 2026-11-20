// The auditor's decision rules as pure functions (C3.3, C3.5 to C3.8): no IO.
import { createHash } from "node:crypto";

export const NOTE_LIMIT = 4000;

/** "notify" only for a result with findings whose hash differs from the last one notified. */
export function decide(result, lastNotifiedHash) {
  if (result.clean) return "record";
  return result.finding_hash === lastNotifiedHash ? "record" : "notify";
}

const canonical = (v) =>
  Array.isArray(v)
    ? `[${v.map(canonical).join(",")}]`
    : v !== null && typeof v === "object"
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`)
          .join(",")}}`
      : JSON.stringify(v);

/** SHA-256 over the findings, independent of their order. */
export function findingHash(findings) {
  const encoded = findings.map(canonical).sort();
  return createHash("sha256").update(encoded.join("\n")).digest("hex");
}

/** Names the ledger, seq, kind, expected and actual values and the anchor state. */
export function incidentNote(finding, anchorState) {
  const note =
    `Ledger ${finding.ledger}: ${finding.kind} at seq ${finding.seq}. ` +
    `Expected ${finding.expected}, found ${finding.actual}. Anchor state: ${anchorState}.`;
  return note.slice(0, NOTE_LIMIT);
}
