export type Finding = { kind: string; seq: number };

export type CheckResult = {
  ledger: string;
  checked_at: string;
  clean: boolean;
  finding_hash: string;
  summary: Finding[];
  incident_note?: string;
};

export type LedgerStatus = {
  latest: CheckResult | null;
  results: CheckResult[];
  latest_note: string | null;
  last_notified_hash: string | null;
};

export type StatusBody = { ledgers: Record<string, LedgerStatus> };
