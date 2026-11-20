export type Finding = { kind: string; seq: number };

export type CheckResult = {
  ledger: string;
  checked_at: string;
  clean: boolean;
  finding_hash: string;
  summary: Finding[];
  incident_note?: string;
};

export const HASH = "a".repeat(64);

export function cleanResult(ledger: string, checkedAt = "2026-10-31T02:07:00Z"): CheckResult {
  return { ledger, checked_at: checkedAt, clean: true, finding_hash: HASH, summary: [] };
}

export function findingResult(ledger: string, seq: number, note?: string): CheckResult {
  return {
    ledger,
    checked_at: "2026-10-31T03:00:00Z",
    clean: false,
    finding_hash: "b".repeat(64),
    summary: [{ kind: "revision_hash_mismatch", seq }],
    ...(note === undefined ? {} : { incident_note: note }),
  };
}

/** The GET /status body: per ledger the latest result, kept results, note and last hash. */
export function statusBody(results: CheckResult[]) {
  const ledgers: Record<string, unknown> = {};
  for (const r of results) {
    ledgers[r.ledger] = {
      latest: r,
      results: [r],
      latest_note: r.incident_note ?? null,
      last_notified_hash: null,
    };
  }
  return { ledgers };
}
