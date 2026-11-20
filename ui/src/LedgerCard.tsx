import { cardState } from "./cardState";
import { stripCells } from "./stripCells";
import { amber, ink, intactGreen, limestone, scarRed } from "./theme";
import type { LedgerStatus } from "./types";

const cellColor = { clean: intactGreen, finding: scarRed, empty: "transparent" } as const;

export function LedgerCard({ name, status }: { name: string; status: LedgerStatus }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  const accent = tone === "red" ? scarRed : intactGreen;
  return (
    <section
      data-testid="ledger-card"
      data-tone={tone}
      style={{
        background: limestone,
        color: ink,
        border: `2px solid ${accent}`,
        borderRadius: 8,
        padding: 16,
        marginBottom: 16,
      }}
    >
      <h2 style={{ margin: 0, fontSize: 18 }}>{name}</h2>
      <p style={{ margin: "4px 0 12px", color: accent, fontWeight: 600 }}>
        {state ? state.text : "No check yet"}
      </p>
      <div style={{ display: "flex", gap: 2 }}>
        {stripCells(status.results).map((cell, i) => (
          <span
            key={i}
            data-testid="strip-cell"
            data-kind={cell.kind}
            title={cell.checked_at ?? "no check"}
            style={{
              width: 8,
              height: 20,
              background: cellColor[cell.kind],
              border: `1px solid ${cell.kind === "empty" ? ink : cellColor[cell.kind]}`,
              opacity: cell.kind === "empty" ? 0.25 : 1,
            }}
          />
        ))}
      </div>
      {status.latest_note ? (
        <pre
          data-testid="incident-note"
          style={{
            marginTop: 12,
            padding: 8,
            whiteSpace: "pre-wrap",
            borderLeft: `4px solid ${amber}`,
            background: "#fff8e6",
          }}
        >
          {status.latest_note}
        </pre>
      ) : null}
    </section>
  );
}
