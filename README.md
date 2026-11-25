<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://github.com/user-attachments/assets/2a126fac-1adf-4213-87c2-8128c0923a0f">
    <img src="https://github.com/user-attachments/assets/652902bc-0535-4db7-a315-08615803b48a" alt="Kyrbeis Night Auditor logo: a stone pillar with three carved lines, a chisel and an amber wax seal on its capstone" width="140" height="202">
  </picture>
  <br>
  Kyrbeis Night Auditor
</h1>

<p align="center"><b>A Kiro Crew app that re-checks your Kyrbeis ledgers while you sleep.</b></p>

<p align="center"><a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2a55bd?style=flat-square" alt="MIT license"></a></p>

**If someone changes a stored row in your [Kyrbeis](https://github.com/alienx5499/Kyrbeis) ledger, even the database admin, Night Auditor tells you at its next check. The alert goes to whoever runs the Kiro Crew gateway, as a Crew notification (the dashboard, or a Slack DM if Crew is connected to Slack). The message carries the incident note: the ledger, the exact seq, the finding, the expected and actual values and the anchor state. You open Night Auditor to see the same note beside that ledger's last checks, look up that row's history, and press Ask the auditor to question the bot about it.**

Under the hood, a Crew bot runs the Kyrbeis `verify` tool on each ledger every six hours and puts the result on a status page. One changed set of findings gives one alert, not one per run.

Built for Kiroween 2026, as my entry for the Best Kiro Crew App bonus prize. It is a separate repo from the main Kyrbeis project, which is entered in the Skeleton Crew category.

- **Repo:** https://github.com/alienx5499/kyrbeis-crew
- **Main project:** https://github.com/alienx5499/Kyrbeis
- **Video (under 3 minutes):** https://youtu.be/FoizhpcAelg ([Night Auditor at 2:42](https://youtu.be/FoizhpcAelg?t=162))

https://github.com/user-attachments/assets/535b3bcc-6523-4b74-b0b3-3bdf0f82d12b

![Night Auditor status page in Kiro Crew: one Invoice Trail ledger, verdict "Ledger intact", 0 open findings and three green bars for the last three checks](https://github.com/user-attachments/assets/4fc78f44-8eab-4533-964e-d924269450d4)

![Night Auditor status page after a row was changed in Postgres: verdict "1 of 1 ledgers changed without a record", the ledger marked "Changed without a record: seq 2", and the open incident note with the expected and actual leaf hashes, two digest mismatches and the anchor state](https://github.com/user-attachments/assets/00f8b5b8-fc2d-41a6-9cb1-171d2f486f5d)

| At a glance |                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Runs in     | Kiro Crew 0.12.2 or later, on macOS or Linux                                                      |
| Ships       | One bot (`kyrbeis-auditor`), one skill (`kyrbeis-audit`), a cron, a status backend and one page   |
| Checks with | The `verify`, `prove` and `history` tools of the Kyrbeis MCP server                               |
| Writes      | Nothing to any ledger. The bot is read-only and the app holds no token                            |
| Alerts      | One per new set of findings, decided in tested backend code                                       |
| Tests       | 66 passing: 34 Node tests, 27 UI tests and 5 installer tests                                      |

## A live run

I ran the app in Kiro Crew against a local Kyrbeis API with the Invoice Trail demo data: 11 revisions of GST invoices, two digests. I triggered the `kyrbeis-verify` cron three times and each run recorded the ledger as intact (first screenshot).

Then I played the database admin. I changed one revision row straight in Postgres, outside the ledger: in invoice DEMO/003 (seq 2) the CGST amount went from 18000 to 81000. On the next run the bot reported `revision_altered` at seq 2 and a `digest_mismatch` for each of the two digests. It wrote the incident note in the second screenshot and the backend sent one alert. The run after that found the same set, so it was recorded with no second alert.

## What the auditor checks

- Every ledger listed in the app settings, through the `verify` tool of the Kyrbeis MCP server. Verify rebuilds each leaf from the stored bytes, recomputes the Merkle tree and compares it with every stored digest and anchor.
- On a new finding it calls `prove` on the first finding and `history` on its document. The note names the ledger, the seq, the finding kind, the expected and actual values and the anchor state, in at most 4000 characters.
- It says "once confirmed" only for an anchor confirmed on Bitcoin, and "pending" otherwise.
- A run that could not finish every check (for example when a Bitcoin header source did not answer) is recorded with a note starting "incomplete". The page never shows it as intact.
- The page keeps the last 48 checks per ledger as bars, newest on the left: green when intact, red on a finding.

## What it does not do

- It does not prevent tampering. History in a Kyrbeis ledger cannot be changed without being detected, and this app does the detecting on a timer. It reports a change after it happened.
- It does not write to any ledger. The bot is read-only: it has no tool that appends, edits or deletes a revision, and it never calls `record_fact`.
- It needs no write token. There is no token in this app. The API URL is the only setting besides the ledger list.
- It sees a change only at the next run, so with the default schedule a change can go unnoticed for up to six hours.

## Install in Kiro Crew

1. Install the Kyrbeis MCP server. From the app folder, run:

   ```sh
   bash scripts/install.sh
   ```

   It downloads the prebuilt `kyrbeis-mcp` binary for your system from the Kyrbeis GitHub release, checks its SHA-256 against `scripts/checksums.txt` and only then copies it to `~/.local/bin`. It compiles nothing and needs no Rust toolchain. Crew also runs it on install (`setup.onInstall`).

   Until that release is published, build the server from the main repo instead (needs Rust):

   ```sh
   git clone https://github.com/alienx5499/Kyrbeis.git
   cargo install --path Kyrbeis/skeleton/crates/kyrbeis-mcp
   ```

   Either way, `kyrbeis-mcp` must be on your `PATH`, because `app.json` starts it by that name.

2. Install and enable the app on your Crew gateway from its local path:

   ```sh
   kirocrew app install ./kyrbeis-crew
   kirocrew app enable kyrbeis-crew
   ```

   These commands call the gateway routes `/api/apps/install` and `/api/apps/kyrbeis-crew/enable` on http://localhost:5476. A plain `curl` to the same routes needs a dashboard token (`kirocrew token`).

3. Open **Night Auditor** in the Crew sidebar. Until a ledger is listed, the page says so.

4. List the ledger ids to watch under `ledgers` in the app settings, and point `KYRBEIS_API_URL` at your Kyrbeis API (see [Settings](#settings)).

5. The cron ships paused. Find its id, resume it and run it once now:

   ```sh
   kirocrew cron list
   kirocrew cron resume <id>
   kirocrew cron trigger <id>
   ```

   When the run ends with no finding, the page shows "Ledger intact" (or "All N ledgers intact" when you watch several).

## Settings

- **API URL.** Set `KYRBEIS_API_URL` in the `kyrbeis` MCP server entry of `app.json` (default `http://localhost:8080`), then run `kirocrew app update kyrbeis-crew` so Crew passes the new value to the bot's MCP server.
- **Ledgers.** List the ledger ids to watch under `ledgers` in the app settings. Crew keeps them in the app's `data/config.json`, and the backend serves the valid names to the bot. A name must match `^[a-z0-9][a-z0-9_-]{0,63}$`.
- **Schedule.** The `kyrbeis-verify` cron ships paused, as the Crew docs advise for a job that needs settings first. Find its id with `kirocrew cron list` and start it with `kirocrew cron resume <id>`.

## How a check runs

`kyrbeis-verify` is an agent cron. Each run starts the `kyrbeis-auditor` bot with the `kyrbeis-audit` skill:

1. The bot reads `data/backend.json` for the backend's loopback port and asks the backend for the ledger list. With an empty list it stops and calls nothing.
2. For each ledger it calls `verify`. On findings it also calls `prove` and `history` and writes the incident note.
3. It posts the result to the backend's `/result` route with `curl`. That is the only shell command it may run, and the allowed patterns accept only loopback ports in the 9000 range.
4. The backend computes the finding hash, stores the result and answers `"notify": true` or `false`. The bot sends one message only when it is true.

To run a check now instead of waiting, trigger the cron:

```sh
kirocrew cron trigger <id>
```

The default interval is 21600 seconds (six hours). Each agent run spends model credits, because a model reads the tool output and writes the note. A plain command cron would cost nothing, but it could not write the note, so I accept one agent run per interval. For a demo, set `every` to 3600 (one hour) in `app.json`: six times as many runs, and six times the credits.

## Alerts and the finding hash

Each result with findings gets a finding hash: a SHA-256 over the findings that does not depend on their order. The backend computes it and makes the alert decision in tested code, not in the bot, and it ignores any hash the caller sends. It keeps the hash of the last alert per ledger. If the next run finds the same set, the result is recorded and no alert goes out. A new or changed set gets a new hash and one alert.

The backend listens on 127.0.0.1 only and uses Node built-ins only. It refuses a result that a web page could send: one with a browser `Origin` header or without a JSON content type. It keeps the newest 48 results per ledger in `<ledger>.results.json`, writes through a temp file and a rename, and sets a corrupt file aside instead of trusting it.

## The bot and the skill

- [`agents/kyrbeis-auditor.json`](agents/kyrbeis-auditor.json): the bot. Its tools are the app's `kyrbeis` MCP server, `fs_read` limited to `data/backend.json`, and `execute_bash` limited to two exact `curl` patterns. Its prompt holds the run book and the wording rules.
- [`skills/kyrbeis-audit/SKILL.md`](skills/kyrbeis-audit/SKILL.md): the same steps as a Crew skill, with what to do when the backend is down (report it, call no ledger clean).
- **Ask the auditor** on the status page opens a chat with the bot, so you can ask about a finding.

## How Kiro was used

I built the app with Kiro from one spec, [`.kiro/specs/night-auditor`](.kiro/specs/night-auditor): requirements first, then a design, then a task list. I wrote each test first and saw it fail before writing the code that makes it pass. [`tests/FAILING_RUNS.md`](tests/FAILING_RUNS.md) records the first failing line of each. The backend and UI also have property tests with fast-check. The Kyrbeis steering files set the vocabulary (ledger, revision, digest, anchor) and the rule that claims stay honest.

Kiro Crew runs the result: an agent cron, a bot, an app skill, the Kyrbeis MCP server from the main project, a backend process and a dashboard page.

## Tests

```sh
pnpm install
pnpm test
bash tests/installer.test.sh
node scripts/check-manifest.mjs app.json
```

`pnpm test` runs 34 Node tests (backend, manifest, content and docs) and 27 UI tests with Vitest. The installer script has 5 shell tests of its own. All 66 pass. The manifest check validates `app.json` against the Crew app reference.

## Layout

- `app.json`: the app manifest.
- `agents/`, `skills/`: the bot and its skill.
- `backend/`: the loopback status backend.
- `ui/`: the status page (React, built to `ui/dist/index.mjs`).
- `scripts/`: the installer, its checksums and the manifest check.
- `tests/`: manifest, content, docs and installer tests.

## Limits

- It finds a change at the next run, not when it happens.
- It is as good as the Kyrbeis verify it calls. A well-formed row added after the newest digest looks like a normal write to verify, so this app cannot flag it either.
- Until OpenTimestamps confirms a digest on Bitcoin, which takes a few hours, the note reports the anchor as pending.
- Every run is an agent run and spends model credits.
- The installer has prebuilt binaries for macOS and Linux on x86_64 and arm64 only.

## License

MIT. See [`LICENSE`](LICENSE).
