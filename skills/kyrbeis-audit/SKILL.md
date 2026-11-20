---
name: kyrbeis-audit
description: Re-verify configured Kyrbeis ledgers, post each result to the Status_Backend, and notify once per new finding set.
triggers:
  - ledger
  - tamper
  - verify
  - invoice
  - audit
---

# Kyrbeis audit

Run these steps for every scheduled or requested audit. You are read-only: never call record_fact and never change data.

## 1. Find the backend and the ledger list

Read `~/.kiro/crew/apps/kyrbeis-crew/data/backend.json` with fs_read. It holds `{"port": P}`; the
Status_Backend is `http://127.0.0.1:P` (loopback only). `curl -s http://127.0.0.1:P/ledgers` returns
the ledgers listed in the kyrbeis-crew app settings as `{"ledgers": [...]}`.

If the list is empty, finish now. Make no calls to Kyrbeis_MCP (no calls to kyrbeis at all) and send
no notification.

## 2. For each ledger

1. Call the kyrbeis `verify` tool for the ledger.
2. Build a Check_Result: `ledger`, `checked_at` (UTC, ISO 8601), `clean`, `summary` (list of
   `{kind, seq}`), and optionally `incident_note`. The backend computes the finding hash.
3. Clean: POST it to `/result`. If verify reports checks that could not run, still post `clean: true`
   with an `incident_note` starting "incomplete", and never describe the ledger as intact.
4. Findings: call `prove` on the first finding and `history` on its document, write an Incident_Note
   (at most 4000 characters: ledger, seq, finding kind, expected versus actual, anchor state; "once
   confirmed" only for an anchor confirmed on Bitcoin), then POST the result with the note.
5. The reply carries `"notify": true` or `false`. Send exactly one notification only when it is
   true. The backend decides, so a finding set is announced once, not on every run.

## 3. Wording

History cannot be changed without being detected. Never claim prevention or absolute immutability.

## 4. If the backend is down

Report the failure in the run output. Do not claim a ledger is clean.
