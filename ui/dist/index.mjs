// src/StatusPage.tsx
import { useAppApi, useChatLauncher, useNavBadge } from "@kirocrew/app-sdk";
import { useEffect, useState } from "react";

// src/cardState.ts
var isIncomplete = (result) => result.clean && (result.incident_note ?? "").startsWith("incomplete");
function cardState(result) {
  const time = result.checked_at.slice(11, 16);
  if (isIncomplete(result)) return { tone: "amber", text: `Incomplete, checked ${time}` };
  if (result.clean) return { tone: "green", text: `Intact, checked ${time}` };
  return { tone: "red", text: `Changed without a record: seq ${result.summary[0]?.seq}` };
}

// src/stripCells.ts
var STRIP_SIZE = 48;
function stripCells(results) {
  const cells = [];
  for (let i = results.length - 1; i >= 0 && cells.length < STRIP_SIZE; i--) {
    const r = results[i];
    cells.push({ kind: isIncomplete(r) ? "incomplete" : r.clean ? "clean" : "finding", checked_at: r.checked_at });
  }
  while (cells.length < STRIP_SIZE) cells.push({ kind: "empty" });
  return cells;
}

// src/theme.ts
var amber = "#d98e04";

// src/tone.ts
var TONE_TEXT = {
  neutral: "text-muted",
  green: "text-ok",
  amber: "text-text-strong",
  red: "text-danger"
};
var CELL_CLASS = { clean: "bg-ok", finding: "bg-danger", empty: "bg-muted/30" };
var INCOMPLETE_STYLE = { background: amber };

// src/LedgerCard.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var shortId = (name) => /^[0-9a-f]{8}-/.test(name) ? name.slice(0, 8) : name;
function LedgerCard({ name, status }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  return /* @__PURE__ */ jsxs("li", { "data-testid": "ledger-card", "data-tone": tone, className: "flex flex-col gap-2 py-4", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center justify-between gap-x-6 gap-y-2", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 items-baseline gap-3", children: [
        /* @__PURE__ */ jsx("span", { "data-testid": "ledger-id", title: name, className: "font-mono text-sm text-text-strong", children: shortId(name) }),
        /* @__PURE__ */ jsxs("span", { className: `flex items-center gap-1.5 text-sm ${state ? TONE_TEXT[tone] : "text-muted"}`, children: [
          tone === "amber" ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "h-3 w-[3px]", style: INCOMPLETE_STYLE }) : null,
          state ? state.text : "No check yet"
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-px", role: "img", "aria-label": `Last ${STRIP_SIZE} checks, newest first`, children: stripCells(status.results).map((cell, i) => /* @__PURE__ */ jsx(
        "span",
        {
          "data-testid": "strip-cell",
          "data-kind": cell.kind,
          title: cell.checked_at ?? "no check",
          className: `h-4 w-[3px] ${cell.kind === "incomplete" ? "" : CELL_CLASS[cell.kind]}`,
          style: cell.kind === "incomplete" ? INCOMPLETE_STYLE : void 0
        },
        i
      )) })
    ] }),
    status.latest_note ? /* @__PURE__ */ jsxs("details", { className: "group text-sm", children: [
      /* @__PURE__ */ jsx("summary", { className: "w-fit cursor-pointer select-none text-muted hover:text-text-strong", children: "Show details" }),
      /* @__PURE__ */ jsx(
        "p",
        {
          "data-testid": "incident-note",
          className: "mt-2 max-w-3xl whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-text",
          children: status.latest_note
        }
      )
    ] }) : null
  ] });
}

// src/logo.png
var logo_default = "data:image/png;base64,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";

// src/Summary.tsx
import { jsxs as jsxs2 } from "react/jsx-runtime";
function Summary({ ledgers }) {
  const open = ledgers.filter((s) => s.latest !== null && !s.latest.clean).length;
  const newest = ledgers.map((s) => s.latest?.checked_at).filter((t) => t !== void 0).sort().at(-1);
  const last = newest === void 0 ? "none yet" : `${newest.slice(5, 10)} ${newest.slice(11, 16)} UTC`;
  return /* @__PURE__ */ jsxs2("p", { className: "flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted tabular-nums", children: [
    /* @__PURE__ */ jsxs2("span", { "data-testid": "stat-ledgers", "data-tone": "neutral", children: [
      ledgers.length,
      " ",
      ledgers.length === 1 ? "ledger" : "ledgers"
    ] }),
    /* @__PURE__ */ jsxs2("span", { "data-testid": "stat-open", "data-tone": open > 0 ? "red" : "green", className: open > 0 ? "text-danger" : void 0, children: [
      open,
      " open ",
      open === 1 ? "finding" : "findings"
    ] }),
    /* @__PURE__ */ jsxs2("span", { "data-testid": "stat-last", "data-tone": "neutral", children: [
      "Last check ",
      last
    ] })
  ] });
}

// src/verdict.ts
function verdict(ledgers) {
  const latest = ledgers.flatMap((s) => s.latest ? [s.latest] : []);
  const n = ledgers.length;
  if (latest.length === 0) return { tone: "neutral", text: "No ledger checked yet" };
  const changed = latest.filter((r) => !r.clean).length;
  if (changed > 0) return { tone: "red", text: `${changed} of ${n} ledgers changed without a record` };
  const unfinished = latest.filter(isIncomplete).length;
  if (unfinished > 0) return { tone: "amber", text: `${unfinished} of ${n} checks could not finish` };
  return { tone: "green", text: n === 1 ? "Ledger intact" : `All ${n} ledgers intact` };
}

// src/StatusPage.tsx
import { jsx as jsx2, jsxs as jsxs3 } from "react/jsx-runtime";
var AGENT = "kyrbeis-auditor";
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
  const ledgers = entries.map(([, s]) => s);
  const v = verdict(ledgers);
  const tone = failed ? "red" : v.tone;
  return /* @__PURE__ */ jsxs3("div", { className: "mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 pt-6 pb-10", children: [
    /* @__PURE__ */ jsxs3("header", { className: "flex flex-wrap items-start justify-between gap-4", children: [
      /* @__PURE__ */ jsxs3("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsx2("img", { src: logo_default, alt: "", width: 44, height: 44, className: "shrink-0" }),
        /* @__PURE__ */ jsxs3("div", { className: "flex flex-col", children: [
          /* @__PURE__ */ jsx2("span", { className: "text-xs text-muted", children: "Kyrbeis" }),
          /* @__PURE__ */ jsx2("h1", { className: "text-xl font-semibold leading-tight text-text-strong", children: "Night Auditor" }),
          /* @__PURE__ */ jsx2("p", { "data-testid": "verdict", "data-tone": tone, className: `text-sm ${TONE_TEXT[tone]}`, children: failed ? "Status unavailable" : status ? v.text : "Reading the latest checks\u2026" })
        ] })
      ] }),
      /* @__PURE__ */ jsx2(
        "button",
        {
          type: "button",
          onClick: () => launchChat(AGENT),
          className: "rounded-md border border-border px-3 py-1.5 text-sm text-text-strong hover:bg-muted/30",
          children: "Ask the auditor"
        }
      )
    ] }),
    failed ? /* @__PURE__ */ jsx2("p", { role: "alert", className: "rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger", children: "The status service did not answer. Check that the app is enabled, then reload." }) : null,
    status && entries.length === 0 ? /* @__PURE__ */ jsxs3("div", { className: "text-sm text-muted", children: [
      "No ledger has been checked yet. List the ledgers to watch in the app settings (",
      /* @__PURE__ */ jsx2("code", { className: "font-mono", children: "ledgers" }),
      "), then resume the kyrbeis-verify schedule."
    ] }) : null,
    entries.length > 0 ? /* @__PURE__ */ jsxs3("section", { className: "flex flex-col gap-2", children: [
      /* @__PURE__ */ jsx2(Summary, { ledgers }),
      /* @__PURE__ */ jsx2("ul", { className: "divide-y divide-border border-b border-t-2 border-b-border", style: { borderTopColor: amber }, children: entries.map(([name, s]) => /* @__PURE__ */ jsx2(LedgerCard, { name, status: s }, name)) }),
      /* @__PURE__ */ jsxs3("p", { className: "text-xs text-muted", children: [
        "Bars: last ",
        STRIP_SIZE,
        " checks, newest on the left. Kyrbeis finds a changed row on the next check. Read-only."
      ] })
    ] }) : null
  ] });
}
export {
  StatusPage as default
};
