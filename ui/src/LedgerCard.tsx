import { cardState } from "./cardState";
import { STRIP_SIZE, stripCells } from "./stripCells";
import { CELL_CLASS, INCOMPLETE_STYLE, TONE_TEXT } from "./tone";
import type { LedgerStatus } from "./types";

/** A UUID ledger id reads as its first group; the full id stays in the title. */
const shortId = (name: string) => (/^[0-9a-f]{8}-/.test(name) ? name.slice(0, 8) : name);

export function LedgerCard({ name, status }: { name: string; status: LedgerStatus }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  return (
    <li data-testid="ledger-card" data-tone={tone} className="flex flex-col gap-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex min-w-0 items-baseline gap-3">
          <span data-testid="ledger-id" title={name} className="font-mono text-sm text-text-strong">
            {shortId(name)}
          </span>
          <span
            className={`flex items-center gap-1.5 text-sm ${state ? TONE_TEXT[tone] : "text-muted"}`}
          >
            {tone === "amber" ? (
              <span aria-hidden="true" className="h-3 w-[3px]" style={INCOMPLETE_STYLE} />
            ) : null}
            {state ? state.text : "No check yet"}
          </span>
        </div>
        <div
          className="flex items-center gap-px"
          role="img"
          aria-label={`Last ${STRIP_SIZE} checks, newest first`}
        >
          {stripCells(status.results).map((cell, i) => (
            <span
              key={i}
              data-testid="strip-cell"
              data-kind={cell.kind}
              title={cell.checked_at ?? "no check"}
              className={`h-4 w-[3px] ${cell.kind === "incomplete" ? "" : CELL_CLASS[cell.kind]}`}
              style={cell.kind === "incomplete" ? INCOMPLETE_STYLE : undefined}
            />
          ))}
        </div>
      </div>
      {status.latest_note ? (
        <details className="group text-sm">
          <summary className="w-fit cursor-pointer select-none text-muted hover:text-text-strong">
            Show details
          </summary>
          <p
            data-testid="incident-note"
            className="mt-2 max-w-3xl whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-text"
          >
            {status.latest_note}
          </p>
        </details>
      ) : null}
    </li>
  );
}
