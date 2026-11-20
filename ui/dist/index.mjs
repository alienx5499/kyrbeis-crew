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
var limestone = "#e4e5e3";
var ink = "#14161c";
var amber = "#d98e04";
var scarRed = "#b3261e";
var intactGreen = "#2f7d4f";
var night = { text: limestone, muted: "#a9adb5", amber: "#e0a43a", green: "#7fc79a", red: "#f0857a" };
var toneColor = { green: intactGreen, amber, red: scarRed };

// src/LedgerCard.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var CELL = { clean: toneColor.green, incomplete: toneColor.amber, finding: toneColor.red };
var shortId = (name) => /^[0-9a-f]{8}-/.test(name) ? name.slice(0, 8) : name;
function LedgerCard({ name, status }) {
  const latest = status.latest;
  const state = latest ? cardState(latest) : null;
  const tone = state?.tone ?? "green";
  const color = state ? toneColor[tone] : void 0;
  return /* @__PURE__ */ jsxs(
    "section",
    {
      "data-testid": "ledger-card",
      "data-tone": tone,
      className: "relative flex flex-col gap-4 overflow-hidden rounded-xl border border-border bg-card p-4 pl-5 shadow-sm",
      children: [
        /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: "absolute inset-y-0 left-0 w-1", style: { background: color ?? "transparent" } }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-start justify-between gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex min-w-0 flex-col gap-0.5", children: [
            /* @__PURE__ */ jsx("span", { className: "text-[11px] uppercase tracking-wider text-muted", children: "Ledger" }),
            /* @__PURE__ */ jsx("span", { "data-testid": "ledger-id", title: name, className: "truncate font-mono text-base text-text-strong", children: shortId(name) })
          ] }),
          /* @__PURE__ */ jsxs(
            "span",
            {
              className: "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-medium",
              style: color ? { color, borderColor: `${color}55`, background: `${color}14` } : void 0,
              children: [
                /* @__PURE__ */ jsx("span", { className: "h-2 w-2 rounded-full", style: { background: color ?? "currentColor" } }),
                state ? state.text : "No check yet"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1.5", children: [
          /* @__PURE__ */ jsx("div", { className: "flex items-end gap-[3px]", "aria-label": `Last ${STRIP_SIZE} checks, newest first`, children: stripCells(status.results).map((cell, i) => /* @__PURE__ */ jsx(
            "span",
            {
              "data-testid": "strip-cell",
              "data-kind": cell.kind,
              title: cell.checked_at ?? "no check",
              className: `w-1 shrink-0 rounded-sm ${cell.kind === "empty" ? "h-3 bg-muted/30" : "h-6"}`,
              style: cell.kind === "empty" ? void 0 : { background: CELL[cell.kind] }
            },
            i
          )) }),
          /* @__PURE__ */ jsxs("span", { className: "text-[11px] text-muted", children: [
            "Last ",
            STRIP_SIZE,
            " checks, newest first"
          ] })
        ] }),
        status.latest_note ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-1 rounded-md border border-dashed p-3", style: { borderColor: `${color}66`, background: `${color}0d` }, children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-semibold uppercase tracking-wider", style: { color }, children: tone === "amber" ? "Run note" : "Incident note" }),
          /* @__PURE__ */ jsx("p", { "data-testid": "incident-note", className: "whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-text", children: status.latest_note })
        ] }) : null
      ]
    }
  );
}

// src/Summary.tsx
import { jsx as jsx2, jsxs as jsxs2 } from "react/jsx-runtime";
var TONE = { neutral: night.text, green: night.green, red: night.red };
function Stat({ id, label, value, tone }) {
  return /* @__PURE__ */ jsxs2("div", { "data-testid": id, "data-tone": tone, className: "flex flex-col gap-1 border-l-2 pl-3", style: { borderColor: `${night.amber}55` }, children: [
    /* @__PURE__ */ jsx2("span", { className: "text-[11px] uppercase tracking-wider", style: { color: night.muted }, children: label }),
    /* @__PURE__ */ jsx2("span", { className: "font-mono text-xl font-semibold tabular-nums", style: { color: TONE[tone] }, children: value })
  ] });
}
function Summary({ ledgers }) {
  const open = ledgers.filter((s) => s.latest !== null && !s.latest.clean).length;
  const newest = ledgers.map((s) => s.latest?.checked_at).filter((t) => t !== void 0).sort().at(-1);
  const last = newest === void 0 ? "none yet" : `${newest.slice(5, 10)} ${newest.slice(11, 16)} UTC`;
  return /* @__PURE__ */ jsxs2("div", { className: "grid grid-cols-1 gap-4 sm:grid-cols-3", children: [
    /* @__PURE__ */ jsx2(Stat, { id: "stat-ledgers", label: "Ledgers watched", value: String(ledgers.length), tone: "neutral" }),
    /* @__PURE__ */ jsx2(Stat, { id: "stat-open", label: "Open findings", value: String(open), tone: open > 0 ? "red" : "green" }),
    /* @__PURE__ */ jsx2(Stat, { id: "stat-last", label: "Last check", value: last, tone: "neutral" })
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
import { jsx as jsx3, jsxs as jsxs3 } from "react/jsx-runtime";
var AGENT = "kyrbeis-auditor";
var VERDICT_COLOR = { neutral: night.text, green: night.green, amber: night.amber, red: night.red };
function Seal() {
  const rim = Array.from({ length: 16 }, (_, i) => {
    const a = i / 16 * Math.PI * 2;
    return `${20 + Math.cos(a) * 18},${20 + Math.sin(a) * 18}`;
  });
  return /* @__PURE__ */ jsxs3("svg", { width: "44", height: "44", viewBox: "0 0 40 40", "aria-hidden": "true", focusable: "false", className: "shrink-0", children: [
    /* @__PURE__ */ jsx3("polygon", { points: rim.join(" "), fill: night.amber }),
    /* @__PURE__ */ jsx3("circle", { cx: "20", cy: "20", r: "12.5", fill: "none", stroke: ink, strokeOpacity: "0.35", strokeWidth: "1.2" }),
    /* @__PURE__ */ jsx3("path", { d: "M14 20.5l4.2 4.2L27 15.6", fill: "none", stroke: ink, strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round" })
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
  const ledgers = entries.map(([, s]) => s);
  const v = verdict(ledgers);
  return /* @__PURE__ */ jsxs3("div", { className: "flex flex-col gap-5 px-6 pt-4 pb-8", children: [
    /* @__PURE__ */ jsxs3("header", { className: "flex flex-col gap-6 rounded-2xl p-6 shadow-sm", style: { background: ink, color: night.text }, children: [
      /* @__PURE__ */ jsxs3("div", { className: "flex flex-wrap items-start justify-between gap-4", children: [
        /* @__PURE__ */ jsxs3("div", { className: "flex items-center gap-4", children: [
          /* @__PURE__ */ jsx3(Seal, {}),
          /* @__PURE__ */ jsxs3("div", { className: "flex flex-col gap-1", children: [
            /* @__PURE__ */ jsx3("span", { className: "text-[11px] font-semibold uppercase tracking-[0.18em]", style: { color: night.amber }, children: "Kyrbeis \xB7 Night Auditor" }),
            /* @__PURE__ */ jsx3("h1", { "data-testid": "verdict", "data-tone": failed ? "red" : v.tone, className: "text-2xl font-bold tracking-tight", style: { color: VERDICT_COLOR[failed ? "red" : v.tone] }, children: failed ? "Status unavailable" : status ? v.text : "Reading the latest checks\u2026" })
          ] })
        ] }),
        /* @__PURE__ */ jsx3(
          "button",
          {
            type: "button",
            onClick: () => launchChat(AGENT),
            className: "rounded-md px-3.5 py-2 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
            style: { background: night.amber, color: ink, outlineColor: night.amber },
            children: "Ask the auditor"
          }
        )
      ] }),
      /* @__PURE__ */ jsx3("p", { className: "max-w-2xl text-sm leading-relaxed", style: { color: night.muted }, children: "Re-verifies your Kyrbeis ledgers on a schedule and raises one alert, with proof, when a stored row no longer matches. Read-only: it never writes to a ledger." }),
      entries.length > 0 ? /* @__PURE__ */ jsx3(Summary, { ledgers }) : null
    ] }),
    failed ? /* @__PURE__ */ jsx3("p", { role: "alert", className: "rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger", children: "The status service did not answer. Check that the app is enabled, then reload." }) : null,
    status && entries.length === 0 ? /* @__PURE__ */ jsxs3("div", { className: "rounded-xl border border-border bg-card p-4 text-sm text-muted", children: [
      "No ledger has been checked yet. List the ledgers to watch in the app settings (",
      /* @__PURE__ */ jsx3("code", { className: "font-mono", children: "ledgers" }),
      "), then resume the kyrbeis-verify schedule."
    ] }) : null,
    entries.length > 0 ? /* @__PURE__ */ jsx3("div", { className: "grid grid-cols-1 gap-3 lg:grid-cols-2", children: entries.map(([name, s]) => /* @__PURE__ */ jsx3(LedgerCard, { name, status: s }, name)) }) : null
  ] });
}
export {
  StatusPage as default
};
