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

// src/LedgerCard.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var CELL = { clean: "bg-ok", finding: "bg-danger", empty: "bg-muted/30" };
var shortId = (name) => /^[0-9a-f]{8}-/.test(name) ? name.slice(0, 8) : name;
function LedgerCard({ name, status }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  const pill = tone === "red" ? "border-danger/30 bg-danger/10 text-danger" : "border-ok/30 bg-ok/10 text-ok";
  const finding = tone === "red";
  return /* @__PURE__ */ jsxs(
    "section",
    {
      "data-testid": "ledger-card",
      "data-tone": tone,
      className: `flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm ${finding ? "border-danger/40" : "border-border"}`,
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-col gap-0.5", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] uppercase tracking-tight text-muted", children: "Ledger" }),
            /* @__PURE__ */ jsx("span", { "data-testid": "ledger-id", title: name, className: "truncate font-mono text-sm text-text-strong", children: shortId(name) })
          ] }),
          /* @__PURE__ */ jsxs("span", { className: `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${pill}`, children: [
            /* @__PURE__ */ jsx("span", { className: `h-2 w-2 rounded-full ${finding ? "bg-danger" : "bg-ok"}` }),
            state ? state.text : "No check yet"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1", children: [
          /* @__PURE__ */ jsx("div", { className: "flex items-end gap-0.5", "aria-label": `Last ${STRIP_SIZE} checks, newest first`, children: stripCells(status.results).map((cell, i) => /* @__PURE__ */ jsx(
            "span",
            {
              "data-testid": "strip-cell",
              "data-kind": cell.kind,
              title: cell.checked_at ?? "no check",
              className: `h-6 w-1.5 shrink-0 rounded-full ${CELL[cell.kind]}`
            },
            i
          )) }),
          /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-muted", children: [
            "Last ",
            STRIP_SIZE,
            " checks, newest first"
          ] })
        ] }),
        status.latest_note ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1 rounded-md border-l-4 border-danger/50 bg-danger/5 p-3", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold uppercase tracking-tight text-danger", children: "Incident note" }),
          /* @__PURE__ */ jsx("p", { "data-testid": "incident-note", className: "whitespace-pre-wrap break-words text-[13px] leading-relaxed text-text", children: status.latest_note })
        ] }) : null
      ]
    }
  );
}

// src/Summary.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var TONE = {
  neutral: "text-text-strong",
  green: "text-ok",
  red: "text-danger"
};
function Stat({ id, label, value, tone }) {
  return /* @__PURE__ */ jsxs2(
    "div",
    {
      "data-testid": id,
      "data-tone": tone,
      className: "flex flex-col gap-1 rounded-xl border border-border bg-card p-4 shadow-sm",
      children: [
        /* @__PURE__ */ jsx2("span", { className: "text-[11px] uppercase tracking-tight text-muted", children: label }),
        /* @__PURE__ */ jsx2("span", { className: `text-2xl font-semibold tabular-nums ${TONE[tone]}`, children: value })
      ]
    }
  );
}
function Summary({ ledgers }) {
  const open = ledgers.filter((s) => s.latest !== null && !s.latest.clean).length;
  const newest = ledgers.map((s) => s.latest?.checked_at).filter((t) => t !== void 0).sort().at(-1);
  const last = newest === void 0 ? "none yet" : `${newest.slice(5, 10)} ${newest.slice(11, 16)} UTC`;
  return /* @__PURE__ */ jsxs2("div", { className: "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-2", children: [
    /* @__PURE__ */ jsx2(Stat, { id: "stat-ledgers", label: "Ledgers watched", value: String(ledgers.length), tone: "neutral" }),
    /* @__PURE__ */ jsx2(Stat, { id: "stat-open", label: "Open findings", value: String(open), tone: open > 0 ? "red" : "green" }),
    /* @__PURE__ */ jsx2(Stat, { id: "stat-last", label: "Last check", value: last, tone: "neutral" })
  ] });
}

// src/theme.ts
var amber = "#d98e04";

// src/StatusPage.tsx
import { Fragment, jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var AGENT = "kyrbeis-auditor";
function Seal() {
  return /* @__PURE__ */ jsxs3("svg", { width: "22", height: "22", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false", children: [
    /* @__PURE__ */ jsx3("title", { children: "Kyrbeis" }),
    /* @__PURE__ */ jsx3("circle", { cx: "12", cy: "12", r: "9", fill: amber }),
    /* @__PURE__ */ jsx3("path", { d: "M8 12.5l2.6 2.6L16 9.7", fill: "none", stroke: "currentColor", strokeWidth: "2.2", strokeLinecap: "round" })
  ] });
}
function StatusPage() {
  const api = useAppApi();
  const setBadge = useNavBadge();
  const launchChat = useChatLauncher();
  const [status, setStatus] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    api.get("/apps/kyrbeis-crew/api/status").then((body) => {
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
  return /* @__PURE__ */ jsxs3("div", { className: "flex flex-col gap-4 px-6 pt-4 pb-8", children: [
    /* @__PURE__ */ jsxs3("header", { className: "flex flex-wrap items-end justify-between gap-4", children: [
      /* @__PURE__ */ jsxs3("div", { className: "flex flex-col gap-1", children: [
        /* @__PURE__ */ jsxs3("h1", { className: "flex items-center gap-2 text-2xl font-bold tracking-tight text-text-strong", children: [
          /* @__PURE__ */ jsx3(Seal, {}),
          "Night Auditor"
        ] }),
        /* @__PURE__ */ jsx3("p", { className: "text-sm text-muted", children: "Re-verifies your Kyrbeis ledgers on a schedule and raises one alert, with proof, when a stored row no longer matches. Read-only." })
      ] }),
      /* @__PURE__ */ jsx3(
        "button",
        {
          type: "button",
          onClick: () => launchChat(AGENT),
          className: "rounded-md border border-border px-3 py-2 text-sm font-medium text-text-strong hover:bg-accent/10",
          children: "Ask the auditor"
        }
      )
    ] }),
    failed ? /* @__PURE__ */ jsx3("p", { role: "alert", className: "rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger", children: "The status service did not answer. Check that the app is enabled, then reload." }) : null,
    status === null && !failed ? /* @__PURE__ */ jsx3("p", { className: "text-sm text-muted", children: "Reading the latest checks\u2026" }) : null,
    status && entries.length === 0 ? /* @__PURE__ */ jsxs3("div", { className: "rounded-xl border border-border bg-card p-4 text-sm text-muted", children: [
      "No ledger has been checked yet. List the ledgers to watch in the app settings (",
      /* @__PURE__ */ jsx3("code", { className: "font-mono", children: "ledgers" }),
      "), then resume the kyrbeis-verify schedule."
    ] }) : null,
    entries.length > 0 ? /* @__PURE__ */ jsxs3(Fragment, { children: [
      /* @__PURE__ */ jsx3(Summary, { ledgers: entries.map(([, s]) => s) }),
      /* @__PURE__ */ jsx3("div", { className: "grid grid-cols-1 gap-3 lg:grid-cols-2", children: entries.map(([name, s]) => /* @__PURE__ */ jsx3(LedgerCard, { name, status: s }, name)) })
    ] }) : null
  ] });
}
export {
  StatusPage as default
};
