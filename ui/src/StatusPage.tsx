import { useAppApi, useChatLauncher, useNavBadge } from "@kirocrew/app-sdk";
import { useEffect, useState } from "react";
import { LedgerCard } from "./LedgerCard";
import logo from "./logo.png";
import { Summary } from "./Summary";
import { STRIP_SIZE } from "./stripCells";
import { amber } from "./theme";
import { TONE_TEXT } from "./tone";
import type { StatusBody } from "./types";
import { verdict } from "./verdict";

const AGENT = "kyrbeis-auditor";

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

  const tone = failed ? "red" : v.tone;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 pt-6 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" width={44} height={44} className="shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs text-muted">Kyrbeis</span>
            <h1 className="text-xl font-semibold leading-tight text-text-strong">Night Auditor</h1>
            <p data-testid="verdict" data-tone={tone} className={`text-sm ${TONE_TEXT[tone]}`}>
              {failed ? "Status unavailable" : status ? v.text : "Reading the latest checks…"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => launchChat(AGENT)}
          className="rounded-md border border-border px-3 py-1.5 text-sm text-text-strong hover:bg-muted/30"
        >
          Ask the auditor
        </button>
      </header>
      {failed ? (
        <p
          role="alert"
          className="rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
        >
          The status service did not answer. Check that the app is enabled, then reload.
        </p>
      ) : null}
      {status && entries.length === 0 ? (
        <div className="text-sm text-muted">
          No ledger has been checked yet. List the ledgers to watch in the app settings (
          <code className="font-mono">ledgers</code>), then resume the kyrbeis-verify schedule.
        </div>
      ) : null}
      {entries.length > 0 ? (
        <section className="flex flex-col gap-2">
          <Summary ledgers={ledgers} />
          <ul
            className="divide-y divide-border border-b border-t-2 border-b-border"
            style={{ borderTopColor: amber }}
          >
            {entries.map(([name, s]) => (
              <LedgerCard key={name} name={name} status={s} />
            ))}
          </ul>
          <p className="text-xs text-muted">
            Bars: last {STRIP_SIZE} checks, newest on the left. Kyrbeis finds a changed row on the
            next check. Read-only.
          </p>
        </section>
      ) : null}
    </div>
  );
}
