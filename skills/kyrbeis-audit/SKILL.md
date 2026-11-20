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

## 1. Read the ledger list

Read the app config of kyrbeis-crew (`GET /api/apps/kyrbeis-crew/config`). It has the shape `{ "ledgers": ["acme", "agent-actions"] }`.

If the app config lists no ledger, finish now. Make no calls to Kyrbeis_MCP (no calls to kyrbeis at all) and send no notification.

Reach the Status_Backend through the gateway proxy at `http://localhost:5476/apps/kyrbeis-crew/api/` (5476 is the default gateway port; use `KIROCREW_PORT` when it is set): `GET status` and `POST result`.

## 2. For each ledger

1. Call `GET status` on the backend and read `last_notified_hash` for the ledger.
2. Call the kyrbeis `verify` tool for the ledger.
3. Build a Check_Result: `ledger`, `checked_at` (UTC, ISO 8601), `clean`, `finding_hash`, `summary` (list of `{kind, seq}`), and optionally `incident_note`.
   - `finding_hash` is the SHA-256 of the findings sorted and joined, so order does not matter. A clean result uses the hash of the empty list.

### Clean result

POST the Check_Result to `result`. Send no notification.

If verify reports incomplete checks, still record it as clean, add the note "incomplete", and never describe it as intact without that note.

### Result with findings

1. Call `prove` on the first finding and `history` on its document.
2. Write an Incident_Note (at most 4000 characters) with the ledger, seq, finding kind, expected versus actual, and the anchor state. Say "once confirmed" only for an anchor confirmed on Bitcoin.
3. If `finding_hash` equals `last_notified_hash`, POST the Check_Result with the note and send no notification.
4. If it differs, POST the Check_Result with the note and `"notified": true`, then send exactly one notification.

## 3. Wording

History cannot be changed without being detected. Never claim prevention or absolute immutability.

## 4. If the backend is down

Report the failure in the run output. Do not claim a ledger is clean.
