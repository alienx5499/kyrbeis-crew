import type { LedgerStatus } from "./types";

type Tone = "neutral" | "green" | "red";

const TONE: Record<Tone, string> = {
  neutral: "text-text-strong",
  green: "text-ok",
  red: "text-danger",
};

function Stat({ id, label, value, tone }: { id: string; label: string; value: string; tone: Tone }) {
  return (
    <div
      data-testid={id}
      data-tone={tone}
      className="flex flex-col gap-1 rounded-xl border border-border bg-card p-4 shadow-sm"
    >
      <span className="text-[11px] uppercase tracking-tight text-muted">{label}</span>
      <span className={`text-2xl font-semibold tabular-nums ${TONE[tone]}`}>{value}</span>
    </div>
  );
}

/** Ledgers watched, open findings and the time of the newest check, in UTC. */
export function Summary({ ledgers }: { ledgers: LedgerStatus[] }) {
  const open = ledgers.filter((s) => s.latest !== null && !s.latest.clean).length;
  const newest = ledgers
    .map((s) => s.latest?.checked_at)
    .filter((t): t is string => t !== undefined)
    .sort()
    .at(-1);
  const last = newest === undefined ? "none yet" : `${newest.slice(5, 10)} ${newest.slice(11, 16)} UTC`;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-2">
      <Stat id="stat-ledgers" label="Ledgers watched" value={String(ledgers.length)} tone="neutral" />
      <Stat id="stat-open" label="Open findings" value={String(open)} tone={open > 0 ? "red" : "green"} />
      <Stat id="stat-last" label="Last check" value={last} tone="neutral" />
    </div>
  );
}
