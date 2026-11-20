# Design Document

## Overview

kyrbeis-crew is the Kyrbeis Night Auditor. A cron wakes the Auditor_Agent every six hours. The agent runs the Audit_Skill for each configured ledger, calls the read-only Kyrbeis_MCP tools, and posts a Check_Result to a small local Status_Backend. A new finding sends one notification. The Status_Page reads the backend and draws one card and a 48 cell strip per ledger.

The app detects changes without being detected as absent. It does not prevent them. A finding is strongest once its digest is confirmed on Bitcoin. The app is read-only and holds no token.

Design decisions:

- **D1. Agent cron, not script cron.** The docs do not confirm a manifest script cron (Open Question 2). Each run uses model credits. The README says so (C4.5).
- **D2. Dedupe lives in the backend, not in the agent's memory.** The agent reads the last notified Finding_Hash from GET `/status`, so a silent, non-persistent session still dedupes (C3.6, C3.7).
- **D3. Pure logic in small modules.** Decision and note building are plain functions with no IO, so they get property tests.
- **D4. No new ledger code.** The app reaches Kyrbeis only through the published `kyrbeis-mcp` tools (structure rule).

## Architecture

```mermaid
flowchart LR
  Cron[Verify_Cron every 21600s] --> Agent[Auditor_Agent + Audit_Skill]
  Agent -->|history, head, verify, get_digest, prove| MCP[Kyrbeis_MCP]
  MCP --> API[Kyrbeis API via KYRBEIS_API_URL]
  Agent -->|GET /status, POST /result| BE[Status_Backend 127.0.0.1]
  Agent -->|one notification per new Finding_Hash| User
  BE --> Data[(data dir JSON)]
  Page[Status_Page] -->|GET /status via gateway proxy| BE
  Page -->|useChatLauncher| Agent
```

Composition root: `app.json` wires agent, skill, MCP server, cron, backend and page. `backend/status.py` is the only program with a `main`, and it wires the store to the HTTP handler.

## Components and Interfaces

### Folder layout

```
apps/kyrbeis-crew/
  app.json  LICENSE  README.md
  agents/kyrbeis-auditor.json
  skills/kyrbeis-audit/SKILL.md
  backend/status.py  backend/store.py  backend/validate.py
  ui/ (src, package.json, build script)  ui/dist/index.mjs
  scripts/install.sh  scripts/checksums.txt  scripts/check_manifest.py
  assets/icon.png
  tests/ (pytest, vitest, shell)
```

Every file stays under 280 lines (R3).

### Manifest (C1)

`app.json` sets the fields in C1.1 to C1.7. `mcpServers.kyrbeis.env` holds only `KYRBEIS_API_URL`, with the value `http://localhost:8080` as a plain default (Q4). `scripts/check_manifest.py` loads a list of documented field names, rejects any other field and names it (C1.10), checks relative paths exist, checks semver, and calls `AppManifest.validate()` when `kirocrew_client` imports (C1.9).

### Agent and skill (C2, C3)

The agent JSON lists `@kirocrew-core` and the five read tools, and never `record_fact`. The prompt states the job and the wording rules, and calls the agent a bot. The skill holds the steps. Two pure helpers define the logic the skill follows, written as a short pseudocode contract in the skill and mirrored by tested Python in `backend/logic.py`:

```python
def decide(result, last_notified_hash) -> "record" | "notify"
def finding_hash(findings) -> str          # sha256 of sorted findings
def incident_note(finding, anchor_state) -> str
```

`decide` returns `notify` only when the result has findings and `finding_hash` differs from `last_notified_hash`. An incomplete verify is stored as clean with an "incomplete" note (C3.8). With no ledgers configured the skill ends before any MCP call (C3.9).

### Status backend (C5)

Python standard library only (`http.server`, `json`, `hashlib`). Binds 127.0.0.1.

| Route | Purpose |
|---|---|
| GET `/health` | liveness |
| GET `/status` | per ledger: latest, kept results, latest note, last notified hash |
| POST `/result` | validate, store, return the stored record |

`validate.py` checks body size (16384 bytes, else 413), note length (4000 characters, else 413), the Ledger_Name pattern, and field presence and types (else 400). `store.py` keeps one JSON file per ledger in the app data directory, trims to the newest 48, writes through a temp file and rename, and renames an unreadable file to `<name>.bad-<time>` before starting empty (C5.10).

### Status page (C6)

One React page built with esbuild to `ui/dist/index.mjs`. Externals: react, react-dom, react/jsx-runtime, lucide-react, `@kirocrew/app-sdk`. Pure view helpers, `cardState(result)` and `stripCells(results)`, return the card text and exactly 48 cells. The page calls `useNavBadge(openIncidents)` and `useChatLauncher` for "Ask the auditor". Colors: limestone `#e4e5e3`, ink `#14161c`, amber, scar red. Copy never claims prevention.

### Installer (C7)

`scripts/install.sh` maps `uname -s` and `uname -m` to an asset name `kyrbeis-mcp-<os>-<arch>` (Q11), downloads it from the `alienx5499/Kyrbeis` release, hashes it with `shasum -a 256`, and compares with `scripts/checksums.txt`. On a mismatch or missing entry it deletes the file, prints both hashes, and exits non-zero. It never calls cargo. On a match it installs to `~/.local/bin/kyrbeis-mcp` with mode 755.

## Data Models

Check_Result (JSON, one per verification):

```json
{
  "ledger": "acme",
  "checked_at": "2026-10-31T02:00:00Z",
  "clean": false,
  "finding_hash": "<64 hex>",
  "summary": [{"kind": "revision_hash_mismatch", "seq": 42}],
  "incident_note": "optional text, at most 4000 characters"
}
```

Stored ledger file: `{ "results": [Check_Result, ...up to 48], "last_notified_hash": "<hex or null>" }`. `last_notified_hash` changes only when the agent posts a result flagged `notified: true`. Posting is the only write path, and it carries no secret.

App config shape (Q8): `{ "ledgers": ["acme", "agent-actions"] }`, read through `GET /api/apps/kyrbeis-crew/config`.

## Open Question Resolutions

Marked **USER** needs a decision before tasks start. The rest use the stated default.

| # | Default | Status |
|---|---|---|
| 1 | Use `scripts/check_manifest.py` plus `AppManifest.validate()` when importable. The catalog `validate.py` is not used. | Default |
| 2 | Agent cron (D1). Revisit if docs confirm a script cron. | Default |
| 3 | Treat `silent` and `persistent_session` as valid, and keep them in the documented-field list. | Default |
| 4 | Plain `KYRBEIS_API_URL` default value in the manifest. `setup.onInstall` and the README tell the user to change it. No `${VAR}` expansion assumed. | Default |
| 5 | List tools as `kyrbeis.history` and so on, and add `permissions.mcpTools` only if the Crew runtime rejects the agent without it. Check on first load. | Default, verify at build |
| 6 | `permissions.api` lists `/api/apps/kyrbeis-crew/*` and the page calls the proxy path `/apps/kyrbeis-crew/api/status`. | Default, verify at build |
| 7 | Follow the Dynatrace pattern: read `data/backend.json` for the port, call 127.0.0.1. | Default |
| 8 | Config shape above, with a `configSchema` in the manifest and no custom settings screen. | Default |
| 9 | README gives a fourth command, `scripts/install.sh`, and `ui/dist/index.mjs` is committed. | Default |
| 10 | No source mark of 180 pixels exists. Which file is the source for `assets/icon.png`? Until answered, the build step fails with a clear message instead of making art. | **USER** |
| 11 | Asset names `kyrbeis-mcp-<os>-<arch>`, os in `macos`,`linux`, arch in `x86_64`,`aarch64`. No release exists yet, so `checksums.txt` starts empty and the installer fails closed. A first release must fill it. | **USER** |
| 12 | `apps/kyrbeis-crew/`. | Default |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Reflection: C5.5, C5.6 and C5.7 collapse into one "rejected input changes nothing" property with three generators. C5.2 and C5.9 are one round trip. C3.3, C3.6 and C3.7 are one decision property. C3.8 is a generator case of that property.

### Property 1: Post then read round trip

For any valid Check_Result, posting it and then reading `/status` returns a record equal to the posted one as the latest result for its ledger.

**Validates: Requirements 5.2, 5.9**

### Property 2: Retention keeps the newest 48

For any sequence of valid Check_Results for one ledger, the kept list has at most 48 entries and equals the last 48 posted, in order.

**Validates: Requirements 5.3**

### Property 3: Rejected input changes nothing

For any body that has a Ledger_Name outside the pattern, exceeds 16384 bytes or has a note over 4000 characters, or has a missing or wrongly typed field, the backend returns 400 or 413 as specified and the stored data is byte-equal to before.

**Validates: Requirements 5.5, 5.6, 5.7**

### Property 4: Corrupt store recovery

For any byte string written as a ledger file, startup succeeds with an empty store for that ledger and the original bytes remain under a new name.

**Validates: Requirements 5.10**

### Property 5: Notify only on a new Finding_Hash

For any Check_Result and any last notified hash, `decide` returns `notify` exactly when the result has findings and its Finding_Hash differs from the last notified hash. A clean result, including an incomplete one, never notifies.

**Validates: Requirements 3.3, 3.6, 3.7, 3.8**

### Property 6: Finding_Hash ignores order

For any finding list, every permutation of it gives the same Finding_Hash, and two lists that differ as sets give different hashes.

**Validates: Requirements 3.6**

### Property 7: Incident note is complete

For any finding and anchor state, the Incident_Note contains the ledger, seq, finding kind, expected and actual values, and anchor state, and is at most 4000 characters.

**Validates: Requirements 3.5**

### Property 8: Card text follows the latest result

For any latest Check_Result, a clean one renders "Intact, checked HH:MM" and one with findings renders "Changed without a record: seq N" with the first finding's seq.

**Validates: Requirements 6.2, 6.3**

### Property 9: Strip has 48 cells

For any list of 0 to 100 results, `stripCells` returns exactly 48 cells, the newest results first fill the slots, and the rest are empty.

**Validates: Requirements 6.4**

### Property 10: Manifest rejects unknown fields

For any field name not in the documented list added to a valid manifest, the check fails and names that field.

**Validates: Requirements 1.10**

## Error Handling

| Case | Behavior |
|---|---|
| Bad ledger name, bad type, missing field | 400, nothing stored |
| Body over 16384 bytes, note over 4000 characters | 413, nothing stored |
| Unreadable store file | rename aside, start empty |
| Backend down when the agent posts | the agent reports the failure in its run output and sends no clean claim |
| `verify` incomplete | stored as clean with an "incomplete" note |
| Checksum missing or different | delete download, print both hashes, exit non-zero |
| Unsupported host | exit non-zero, name the OS and CPU |
| No ledgers configured | no MCP calls, run ends |

## Testing Strategy

Tests come first and the failing run is recorded before code (R4).

**Property tests** (Hypothesis for Python, fast-check for TypeScript), at least 256 cases each, one test per property. Each carries the tag `Feature: night-auditor, Property N: <title>` and a `# proves C...` comment with the IDs above. Counterexample seeds go in `tests/regressions/`.

**Example tests:**

- pytest: `result_round_trips`, `oversized_result_rejected`, `bad_ledger_name_rejected`, routes served, loopback bind, empty store shape.
- vitest: `clean_ledger_card_is_green`, `finding_card_shows_seq`, `strip_has_48_cells`, badge count, chat launcher call, build externals.
- shell: `wrong_checksum_fails`, happy path with a local fixture, unsupported host, no `cargo` in the script.
- manifest check: `unknown_field_fails`, plus static checks of agent, skill, cron and README content.
- Repo scans: secret grep, no em dashes, no file over 280 lines (R1 to R3).

**Not property tested:** the Installer, static JSON and Markdown content, and the Crew runtime wiring. These use examples or smoke checks because their behavior does not vary with input. The notification send and the MCP calls are agent actions and are checked once by a manual run against a local Kyrbeis API.

Lint follows the testing rules: `pnpm lint` passes for the UI, and Python is checked with `ruff` if present.

## Change after the build

- The status backend, the manifest check and the backend, manifest, content and docs tests moved from
  Python to Node built-ins and `node --test` (fast-check for the properties). The Crew manifest
  reference allows `backend.type: "node"`, and the app already needs Node for the UI build, so the
  app has one runtime. Behaviour and limits are unchanged; each ported test was shown failing by
  mutation (`tests/FAILING_RUNS.md`).
- The manifest now uses the reference field names: `iconPath`, `setup.configSchema`,
  `backend.type` and `entryPoint`, `ui.entry` and `ui.pages[].route` and `label`. The cron ships
  with `"enabled": false`, as the reference advises for a job that needs settings first.
- The skill reaches the backend through the documented gateway proxy
  `/apps/kyrbeis-crew/api/{path}` instead of reading a port file.
- Still to verify on the first install: the port variable Crew passes for `"port": "auto"`
  (`PORT` assumed), the `kyrbeis.<tool>` names in the bot's tool list, and how a cron agent makes
  the HTTP call to the backend.
