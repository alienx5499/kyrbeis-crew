# Kyrbeis Night Auditor

A Kiro Crew app that watches your Kyrbeis ledgers while you sleep. A Crew bot re-verifies each
ledger on a schedule, shows the result on a status page, and raises one alert, with proof, when a
stored row no longer matches the ledger.

Kyrbeis keeps history in a ledger whose digests are anchored to Bitcoin. Once a digest is
confirmed, that history cannot be changed without being detected when the ledger is verified. This
app runs that verification for you on a timer.

## What it does

- Re-verifies each configured ledger with the `verify` tool of the Kyrbeis MCP server.
- Records every result in a small local backend and shows the last 48 checks per ledger on a status
  page: one card per ledger, green when intact, red with the changed seq on a finding.
- On a new finding, calls `prove` on it and `history` on its document, writes one incident note
  (ledger, seq, finding kind, expected and actual values, anchor state) and sends one alert.
- Says "once confirmed" only for an anchor confirmed on Bitcoin, and "pending" otherwise.

## What it does not do

- It does not prevent tampering. It reports a change after it happened, when verification finds a
  mismatch.
- It does not write to any ledger. The bot is read-only: it has no tool that appends, edits or
  deletes a revision.
- It needs no write token. There is no token in this app; the API URL is the only setting.

## Install

1. Run the installer from the app folder. It downloads the prebuilt `kyrbeis-mcp` binary for your
   system from the Kyrbeis GitHub release and checks its SHA-256 before installing it. It compiles
   nothing and needs no Rust toolchain.

   ```
   bash scripts/install.sh
   ```

2. Install and enable the app on your Crew gateway from its local path:

   ```
   curl -X POST http://localhost:5476/api/apps/install -H 'content-type: application/json' \
     -d '{"source": "./kyrbeis-crew"}'
   curl -X POST http://localhost:5476/api/apps/kyrbeis-crew/enable
   ```

3. Point it at your Kyrbeis API: set `KYRBEIS_API_URL` in the `kyrbeis` MCP server entry of
   `app.json` (default `http://localhost:8080`), list the ledgers to watch in the app settings
   (`ledgers`), then resume the `kyrbeis-verify` cron. It ships paused, as the Crew docs advise for
   a job that needs settings first.

## How the schedule works

The `kyrbeis-verify` cron is an agent cron: each run starts the auditor bot, which gets the ledger
list from the local backend (the backend reads the app settings), verifies each ledger and posts the
result back. The only shell command the bot may run is `curl` to that loopback backend.

- The default interval is 21600 seconds (six hours).
- Each agent run spends model credits, because a model reads the tool output and writes the note. A
  plain command cron would not, but it could not write the incident note, so this app accepts one
  agent run per interval.
- For a demo, set `every` to 3600 (one hour) in `app.json`. That runs six times as often and spends
  six times the credits.

## Alerts and the finding hash

Each result with findings gets a finding hash: a SHA-256 over the findings, the same whatever their
order. The backend computes it and decides whether to alert, in tested code rather than in the
bot. It keeps the hash of the last alert per ledger. If the next run finds the same set,
the result is recorded and no alert is sent; a new or changed set gets a new hash and one alert. A
finding is announced once, not on every run.

A run that could not complete every check (for example when a Bitcoin header source did not answer)
is recorded with the note "incomplete" and is never shown as intact.

## Screenshots

Screenshot placeholders, filled after the first live run.

![Screenshot placeholder: status page with one intact ledger](assets/screenshot-clean.png)

![Screenshot placeholder: status page with a finding and its incident note](assets/screenshot-finding.png)

## How Kiro was used

Built with Kiro from one spec, `.kiro/specs/night-auditor`: requirements first, then a design, then
a task list. Every test was written first and seen failing before the code that makes it pass. The
Kyrbeis steering files set the vocabulary (ledger, revision, digest, anchor) and the rule that
claims stay honest. Kiro Crew runs the result: an agent cron, an app skill, the Kyrbeis MCP server,
a backend process and a dashboard page.

## Layout

- `app.json`: the app manifest.
- `agents/`, `skills/`: the auditor bot and its audit skill.
- `backend/`: the loopback-only status backend (Node built-ins only, no dependencies).
- `ui/`: the status page (React, built to `ui/dist/index.mjs`).
- `scripts/`: the installer and the manifest check.
- `tests/`: manifest, content, docs and installer tests.

## Tests

```
pnpm install
pnpm test
node scripts/check-manifest.mjs app.json
```

## License

MIT. See `LICENSE`.
