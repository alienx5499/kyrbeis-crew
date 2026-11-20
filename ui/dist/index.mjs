// src/StatusPage.tsx
import { useAppApi, useChatLauncher, useNavBadge } from "@kirocrew/app-sdk";
import { useEffect, useState } from "react";

// src/cardState.ts
function cardState(result) {
  if (result.clean) {
    return { tone: "green", text: `Intact, checked ${result.checked_at.slice(11, 16)}` };
  }
  return { tone: "red", text: `Changed without a record: seq ${result.summary[0]?.seq}` };
}

// src/stripCells.ts
var STRIP_SIZE = 48;
function stripCells(results) {
  const cells = [];
  for (let i = results.length - 1; i >= 0 && cells.length < STRIP_SIZE; i--) {
    const r = results[i];
    cells.push({ kind: r.clean ? "clean" : "finding", checked_at: r.checked_at });
  }
  while (cells.length < STRIP_SIZE) cells.push({ kind: "empty" });
  return cells;
}

// src/theme.ts
var limestone = "#e4e5e3";
var ink = "#14161c";
var amber = "#d98e04";
var scarRed = "#b3261e";
var intactGreen = "#2f7d4f";

// src/LedgerCard.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var cellColor = { clean: intactGreen, finding: scarRed, empty: "transparent" };
function LedgerCard({ name, status }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  const accent = tone === "red" ? scarRed : intactGreen;
  return /* @__PURE__ */ jsxs(
    "section",
    {
      "data-testid": "ledger-card",
      "data-tone": tone,
      style: {
        background: limestone,
        color: ink,
        border: `2px solid ${accent}`,
        borderRadius: 8,
        padding: 16,
        marginBottom: 16
      },
      children: [
        /* @__PURE__ */ jsx("h2", { style: { margin: 0, fontSize: 18 }, children: name }),
        /* @__PURE__ */ jsx("p", { style: { margin: "4px 0 12px", color: accent, fontWeight: 600 }, children: state ? state.text : "No check yet" }),
        /* @__PURE__ */ jsx("div", { style: { display: "flex", gap: 2 }, children: stripCells(status.results).map((cell, i) => /* @__PURE__ */ jsx(
          "span",
          {
            "data-testid": "strip-cell",
            "data-kind": cell.kind,
            title: cell.checked_at ?? "no check",
            style: {
              width: 8,
              height: 20,
              background: cellColor[cell.kind],
              border: `1px solid ${cell.kind === "empty" ? ink : cellColor[cell.kind]}`,
              opacity: cell.kind === "empty" ? 0.25 : 1
            }
          },
          i
        )) }),
        status.latest_note ? /* @__PURE__ */ jsx(
          "pre",
          {
            "data-testid": "incident-note",
            style: {
              marginTop: 12,
              padding: 8,
              whiteSpace: "pre-wrap",
              borderLeft: `4px solid ${amber}`,
              background: "#fff8e6"
            },
            children: status.latest_note
          }
        ) : null
      ]
    }
  );
}

// src/StatusPage.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var AGENT = "kyrbeis-auditor";
function StatusPage() {
  const api = useAppApi();
  const setBadge = useNavBadge();
  const launchChat = useChatLauncher();
  const [status, setStatus] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    api.get("/status").then((body) => {
      if (live) setStatus(body);
    }).catch(() => {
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
  return /* @__PURE__ */ jsxs2("main", { style: { background: limestone, color: ink, padding: 24, minHeight: "100%" }, children: [
    /* @__PURE__ */ jsxs2("header", { style: { display: "flex", justifyContent: "space-between", marginBottom: 16 }, children: [
      /* @__PURE__ */ jsx2("h1", { style: { margin: 0, fontSize: 22 }, children: "Kyrbeis Night Auditor" }),
      /* @__PURE__ */ jsx2("button", { type: "button", onClick: () => launchChat(AGENT), children: "Ask the auditor" })
    ] }),
    failed ? /* @__PURE__ */ jsx2("p", { children: "The status service did not answer." }) : null,
    status && entries.length === 0 ? /* @__PURE__ */ jsx2("p", { children: "No ledger has been checked yet." }) : null,
    entries.map(([name, s]) => /* @__PURE__ */ jsx2(LedgerCard, { name, status: s }, name))
  ] });
}
export {
  StatusPage as default
};
