import type { LedgerStatus } from "./types";

/** One quiet line: ledgers watched, open findings, newest check in UTC. */
export function Summary({ ledgers }: { ledgers: LedgerStatus[] }) {
  const open = ledgers.filter((s) => s.latest !== null && !s.latest.clean).length;
  const newest = ledgers
    .map((s) => s.latest?.checked_at)
    .filter((t): t is string => t !== undefined)
    .sort()
    .at(-1);
  const last =
    newest === undefined ? "none yet" : `${newest.slice(5, 10)} ${newest.slice(11, 16)} UTC`;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted tabular-nums">
      <span data-testid="stat-ledgers" data-tone="neutral">
        {ledgers.length} {ledgers.length === 1 ? "ledger" : "ledgers"}
      </span>
      <span
        data-testid="stat-open"
        data-tone={open > 0 ? "red" : "green"}
        className={open > 0 ? "text-danger" : undefined}
      >
        {open} open {open === 1 ? "finding" : "findings"}
      </span>
      <span data-testid="stat-last" data-tone="neutral">
        Last check {last}
      </span>
    </p>
  );
}
