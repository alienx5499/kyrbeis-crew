import { useAppApi, useChatLauncher, useNavBadge } from "@kirocrew/app-sdk";
import { useEffect, useState } from "react";
import { LedgerCard } from "./LedgerCard";
import { Summary } from "./Summary";
import { ink, night } from "./theme";
import type { StatusBody } from "./types";
import { verdict } from "./verdict";

const AGENT = "kyrbeis-auditor";

const VERDICT_COLOR = { neutral: night.text, green: night.green, amber: night.amber, red: night.red };

/** The Kyrbeis mark as a wax seal: a notched rim around a check. Decorative. */
function Seal() {
  const rim = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${20 + Math.cos(a) * 18},${20 + Math.sin(a) * 18}`;
  });
  return (
    <svg width="44" height="44" viewBox="0 0 40 40" aria-hidden="true" focusable="false" className="shrink-0">
      <polygon points={rim.join(" ")} fill={night.amber} />
      <circle cx="20" cy="20" r="12.5" fill="none" stroke={ink} strokeOpacity="0.35" strokeWidth="1.2" />
      <path d="M14 20.5l4.2 4.2L27 15.6" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function StatusPage() {
  const api = useAppApi();
  const setBadge = useNavBadge();
  const launchChat = useChatLauncher();
  const [status, setStatus] = useState<StatusBody | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .get("/apps/kyrbeis-crew/api/status")
      .then((body) => {
        if (live) setStatus(body as StatusBody);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [api]);

  const entries = Object.entries(status?.ledgers ?? {});
  const open = entries.filter(([, s]) => s.latest !== null && !s.latest.clean).length;

  useEffect(() => {
    if (status) setBadge(open);
  }, [status, open, setBadge]);

  const ledgers = entries.map(([, s]) => s);
  const v = verdict(ledgers);

  return (
    <div className="flex flex-col gap-5 px-6 pt-4 pb-8">
      <header className="flex flex-col gap-6 rounded-2xl p-6 shadow-sm" style={{ background: ink, color: night.text }}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Seal />
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: night.amber }}>
                Kyrbeis · Night Auditor
              </span>
              <h1 data-testid="verdict" data-tone={failed ? "red" : v.tone} className="text-2xl font-bold tracking-tight" style={{ color: VERDICT_COLOR[failed ? "red" : v.tone] }}>
                {failed ? "Status unavailable" : status ? v.text : "Reading the latest checks…"}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => launchChat(AGENT)}
            className="rounded-md px-3.5 py-2 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ background: night.amber, color: ink, outlineColor: night.amber }}
          >
            Ask the auditor
          </button>
        </div>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: night.muted }}>
          Re-verifies your Kyrbeis ledgers on a schedule and raises one alert, with proof, when a stored
          row no longer matches. Read-only: it never writes to a ledger.
        </p>
        {entries.length > 0 ? <Summary ledgers={ledgers} /> : null}
      </header>
      {failed ? (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
          The status service did not answer. Check that the app is enabled, then reload.
        </p>
      ) : null}
      {status && entries.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted">
          No ledger has been checked yet. List the ledgers to watch in the app settings (
          <code className="font-mono">ledgers</code>), then resume the kyrbeis-verify schedule.
        </div>
      ) : null}
      {entries.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {entries.map(([name, s]) => (
            <LedgerCard key={name} name={name} status={s} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
