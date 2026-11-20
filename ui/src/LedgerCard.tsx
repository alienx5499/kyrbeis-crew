import { cardState } from "./cardState";
import { STRIP_SIZE, stripCells } from "./stripCells";
import type { LedgerStatus } from "./types";

const CELL = { clean: "bg-ok", finding: "bg-danger", empty: "bg-muted/30" } as const;

/** A UUID ledger id reads as its first group; the full id stays in the title. */
const shortId = (name: string) => (/^[0-9a-f]{8}-/.test(name) ? name.slice(0, 8) : name);

export function LedgerCard({ name, status }: { name: string; status: LedgerStatus }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  const pill =
    tone === "red"
      ? "border-danger/30 bg-danger/10 text-danger"
      : "border-ok/30 bg-ok/10 text-ok";
  const finding = tone === "red";
  return (
    <section
      data-testid="ledger-card"
      data-tone={tone}
      className={`flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm ${finding ? "border-danger/40" : "border-border"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[11px] uppercase tracking-tight text-muted">Ledger</span>
          <span data-testid="ledger-id" title={name} className="truncate font-mono text-sm text-text-strong">
            {shortId(name)}
          </span>
        </div>
        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${pill}`}>
          <span className={`h-2 w-2 rounded-full ${finding ? "bg-danger" : "bg-ok"}`} />
          {state ? state.text : "No check yet"}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-end gap-0.5" aria-label={`Last ${STRIP_SIZE} checks, newest first`}>
          {stripCells(status.results).map((cell, i) => (
            <span
              key={i}
              data-testid="strip-cell"
              data-kind={cell.kind}
              title={cell.checked_at ?? "no check"}
              className={`h-6 w-1.5 shrink-0 rounded-full ${CELL[cell.kind]}`}
            />
          ))}
        </div>
        <span className="text-[11px] text-muted">Last {STRIP_SIZE} checks, newest first</span>
      </div>
      {status.latest_note ? (
        <div className="flex flex-col gap-1 rounded-md border-l-4 border-danger/50 bg-danger/5 p-3">
          <span className="text-[11px] font-semibold uppercase tracking-tight text-danger">Incident note</span>
          <p data-testid="incident-note" className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-text">
            {status.latest_note}
          </p>
        </div>
      ) : null}
    </section>
  );
}
