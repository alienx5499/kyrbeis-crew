import { cardState } from "./cardState";
import { STRIP_SIZE, stripCells } from "./stripCells";
import { toneColor } from "./theme";
import type { LedgerStatus } from "./types";

const CELL = { clean: toneColor.green, incomplete: toneColor.amber, finding: toneColor.red } as const;

/** A UUID ledger id reads as its first group; the full id stays in the title. */
const shortId = (name: string) => (/^[0-9a-f]{8}-/.test(name) ? name.slice(0, 8) : name);

export function LedgerCard({ name, status }: { name: string; status: LedgerStatus }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  const color = state ? toneColor[tone] : undefined;
  return (
    <section
      data-testid="ledger-card"
      data-tone={tone}
      className="relative flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-card p-4 pl-5 shadow-sm"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1" style={{ background: color ?? "transparent" }} />
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[11px] uppercase tracking-wider text-muted">Ledger</span>
          <span data-testid="ledger-id" title={name} className="truncate font-mono text-base text-text-strong">
            {shortId(name)}
          </span>
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium"
          style={color ? { color, borderColor: `${color}55`, background: `${color}14` } : undefined}
        >
          <span className="h-2 w-2 rounded-full" style={{ background: color ?? "currentColor" }} />
          {state ? state.text : "No check yet"}
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-end gap-[3px]" aria-label={`Last ${STRIP_SIZE} checks, newest first`}>
          {stripCells(status.results).map((cell, i) => (
            <span
              key={i}
              data-testid="strip-cell"
              data-kind={cell.kind}
              title={cell.checked_at ?? "no check"}
              className={`w-1 shrink-0 rounded-sm ${cell.kind === "empty" ? "h-3 bg-muted/30" : "h-6"}`}
              style={cell.kind === "empty" ? undefined : { background: CELL[cell.kind] }}
            />
          ))}
        </div>
        <span className="text-[11px] text-muted">Last {STRIP_SIZE} checks, newest first</span>
      </div>
      {status.latest_note ? (
        <div className="flex flex-col gap-1 rounded-md border border-dashed p-3" style={{ borderColor: `${color}66`, background: `${color}0d` }}>
          <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color }}>
            {tone === "amber" ? "Run note" : "Incident note"}
          </span>
          <p data-testid="incident-note" className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-text">
            {status.latest_note}
          </p>
        </div>
      ) : null}
    </section>
  );
}
