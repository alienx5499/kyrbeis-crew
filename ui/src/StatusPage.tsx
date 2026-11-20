import { useAppApi, useChatLauncher, useNavBadge } from "@kirocrew/app-sdk";
import { useEffect, useState } from "react";
import { LedgerCard } from "./LedgerCard";
import { ink, limestone } from "./theme";
import type { StatusBody } from "./types";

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
      .get("/status")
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
    <main style={{ background: limestone, color: ink, padding: 24, minHeight: "100%" }}>
      <header style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 22 }}>Kyrbeis Night Auditor</h1>
        <button type="button" onClick={() => launchChat(AGENT)}>
          Ask the auditor
        </button>
      </header>
      {failed ? <p>The status service did not answer.</p> : null}
      {status && entries.length === 0 ? <p>No ledger has been checked yet.</p> : null}
      {entries.map(([name, s]) => (
        <LedgerCard key={name} name={name} status={s} />
      ))}
    </main>
  );
}
