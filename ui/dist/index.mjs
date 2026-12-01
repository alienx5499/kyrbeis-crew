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
    cells.push({
      kind: isIncomplete(r) ? "incomplete" : r.clean ? "clean" : "finding",
      checked_at: r.checked_at
    });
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
        /* @__PURE__ */ jsxs(
          "span",
          {
            className: `flex items-center gap-1.5 text-sm ${state ? TONE_TEXT[tone] : "text-muted"}`,
            children: [
              tone === "amber" ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "h-3 w-[3px]", style: INCOMPLETE_STYLE }) : null,
              state ? state.text : "No check yet"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsx(
        "div",
        {
          className: "flex items-center gap-px",
          role: "img",
          "aria-label": `Last ${STRIP_SIZE} checks, newest first`,
          children: stripCells(status.results).map((cell, i) => /* @__PURE__ */ jsx(
            "span",
            {
              "data-testid": "strip-cell",
              "data-kind": cell.kind,
              title: cell.checked_at ?? "no check",
              className: `h-4 w-[3px] ${cell.kind === "incomplete" ? "" : CELL_CLASS[cell.kind]}`,
              style: cell.kind === "incomplete" ? INCOMPLETE_STYLE : void 0
            },
            i
          ))
        }
      )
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
    /* @__PURE__ */ jsxs2(
      "span",
      {
        "data-testid": "stat-open",
        "data-tone": open > 0 ? "red" : "green",
        className: open > 0 ? "text-danger" : void 0,
        children: [
          open,
          " open ",
          open === 1 ? "finding" : "findings"
        ]
      }
    ),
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
  if (changed > 0)
    return { tone: "red", text: `${changed} of ${n} ledgers changed without a record` };
  const unfinished = latest.filter(isIncomplete).length;
  if (unfinished > 0)
    return { tone: "amber", text: `${unfinished} of ${n} checks could not finish` };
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
    failed ? /* @__PURE__ */ jsx2(
      "p",
      {
        role: "alert",
        className: "rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger",
        children: "The status service did not answer. Check that the app is enabled, then reload."
      }
    ) : null,
    status && entries.length === 0 ? /* @__PURE__ */ jsxs3("div", { className: "text-sm text-muted", children: [
      "No ledger has been checked yet. List the ledgers to watch in the app settings (",
      /* @__PURE__ */ jsx2("code", { className: "font-mono", children: "ledgers" }),
      "), then resume the kyrbeis-verify schedule."
    ] }) : null,
    entries.length > 0 ? /* @__PURE__ */ jsxs3("section", { className: "flex flex-col gap-2", children: [
      /* @__PURE__ */ jsx2(Summary, { ledgers }),
      /* @__PURE__ */ jsx2(
        "ul",
        {
          className: "divide-y divide-border border-b border-t-2 border-b-border",
          style: { borderTopColor: amber },
          children: entries.map(([name, s]) => /* @__PURE__ */ jsx2(LedgerCard, { name, status: s }, name))
        }
      ),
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
