import { useAppApi, useChatLauncher, useNavBadge } from "@kirocrew/app-sdk";
import { useEffect, useState } from "react";
import { LedgerCard } from "./LedgerCard";
import { Summary } from "./Summary";
import { amber } from "./theme";
import type { StatusBody } from "./types";

const AGENT = "kyrbeis-auditor";

/** The Kyrbeis mark as a small seal: decorative. */
function Seal() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <title>Kyrbeis</title>
      <circle cx="12" cy="12" r="9" fill={amber} />
      <path d="M8 12.5l2.6 2.6L16 9.7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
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

  return (
    <div className="flex flex-col gap-4 px-6 pt-4 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-text-strong">
            <Seal />
            Night Auditor
          </h1>
          <p className="text-sm text-muted">
            Re-verifies your Kyrbeis ledgers on a schedule and raises one alert, with proof, when a
            stored row no longer matches. Read-only.
          </p>
        </div>
        <button
          type="button"
          onClick={() => launchChat(AGENT)}
          className="rounded-md border border-border px-3 py-2 text-sm font-medium text-text-strong hover:bg-accent/10"
        >
          Ask the auditor
        </button>
      </header>
      {failed ? (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
          The status service did not answer. Check that the app is enabled, then reload.
        </p>
      ) : null}
      {status === null && !failed ? <p className="text-sm text-muted">Reading the latest checks…</p> : null}
      {status && entries.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted">
          No ledger has been checked yet. List the ledgers to watch in the app settings (
          <code className="font-mono">ledgers</code>), then resume the kyrbeis-verify schedule.
        </div>
      ) : null}
      {entries.length > 0 ? (
        <>
          <Summary ledgers={entries.map(([, s]) => s)} />
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {entries.map(([name, s]) => (
              <LedgerCard key={name} name={name} status={s} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
