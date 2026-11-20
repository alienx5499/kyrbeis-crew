# Requirements Document

## Introduction

kyrbeis-crew is the Kyrbeis Night Auditor: a Kiro Crew app that re-verifies Kyrbeis ledgers on a schedule. It alerts once, with proof, when a stored row no longer matches the ledger. It is read-only. It detects changes without being detected as absent; it does not prevent them. A ledger is only as strong as its digests, so a finding counts as strongest once its digest is confirmed on Bitcoin.

The app lives in `apps/kyrbeis-crew/` of this repository and will be copied to its own repository later. This spec covers requirements C1 to C8. Each acceptance criterion has an ID such as C5.2 so tests can write `// proves C5.2`.

Doc sources checked: kiro.dev Crew docs (apps overview, manifest, build-first-app, sdk, publishing, cron), the `kirocrew-app-dev` skill in kirodotdev/KiroCrew, and the Dynatrace reference `app.json`. Anything not found there is listed under Open Questions.

## Glossary

- **Night_Auditor**: the kyrbeis-crew app as a whole.
- **Auditor_Agent**: the agent defined in `agents/kyrbeis-auditor.json`.
- **Audit_Skill**: the skill in `skills/kyrbeis-audit/SKILL.md`.
- **Verify_Cron**: the cron job named `kyrbeis-verify`.
- **Status_Backend**: the Python service in `backend/status.py`.
- **Status_Page**: the one React page in `ui/`, built to `ui/dist/index.mjs`.
- **Installer**: the script `scripts/install.sh`.
- **Manifest**: the file `app.json`.
- **Check_Result**: one stored record of one verification of one ledger: ledger name, time, clean flag, finding hash, finding list summary, optional incident note.
- **Finding_Hash**: the SHA-256 of the sorted finding list of a ledger, used to tell a new finding from a repeat.
- **Incident_Note**: a short text with ledger, seq, finding kind, expected versus actual, and anchor state.
- **Ledger_Name**: a ledger id matching `^[a-z0-9][a-z0-9_-]{0,63}$`.
- **Kyrbeis_MCP**: the `kyrbeis-mcp` binary exposing record_fact, history, head, verify, get_digest, prove.
- **Ledger**, **Journal**, **Revision**, **Digest**, **Proof**, **Anchor**, **Tamper finding**, **Clean**, **Verification**: as defined in the language steering rule.

## Requirements

### Requirement 1: Manifest (C1)

**User Story:** As a Crew user, I want a valid manifest, so that Crew installs and registers the Night_Auditor without errors.

#### Acceptance Criteria

1. THE Manifest SHALL set name `kyrbeis-crew`, version `0.1.0`, displayName `Kyrbeis Night Auditor`, author `alienx5499`, license `MIT`, and minKiroCrewVersion `0.12.2`.
2. THE Manifest SHALL set a description, a tags list, and platform.os to `macos` and `linux`.
3. THE Manifest SHALL list `agents/kyrbeis-auditor.json` under agents and `skills/kyrbeis-audit` under skills.
4. THE Manifest SHALL define mcpServers.kyrbeis with command `kyrbeis-mcp` and an env object whose only key is `KYRBEIS_API_URL`.
5. THE Manifest SHALL contain no token, password, key, or URL with credentials.
6. THE Manifest SHALL set permissions.api to the Night_Auditor's own routes, permissions.cron to true, and no other permission grant.
7. THE Manifest SHALL declare crons, backend, ui with one page, and setup.onInstall.
8. WHEN the Manifest is checked, THE validation script SHALL confirm that every field name is documented, every path is relative and exists, and the version is semver.
9. WHEN `kirocrew_client.AppManifest.validate()` is available, THE validation script SHALL also report no errors from it.
10. IF the Manifest contains a field not in the checked docs, THEN THE validation script SHALL fail and name the field.

### Requirement 2: Auditor agent (C2)

**User Story:** As an operator, I want one agent with a narrow job, so that the audit is predictable and cheap.

#### Acceptance Criteria

1. THE Auditor_Agent SHALL set name `kyrbeis-auditor` and model `auto`.
2. THE Auditor_Agent SHALL list the tool `@kirocrew-core` and the Kyrbeis_MCP tools history, head, verify, get_digest, and prove.
3. THE Auditor_Agent SHALL NOT list the tool record_fact.
4. THE Auditor_Agent prompt SHALL state the job: verify each configured ledger, report findings with proof, and never change data.
5. THE Auditor_Agent prompt SHALL state the wording rules: say "cannot be changed without being detected" and "once confirmed", and never claim prevention or absolute immutability.
6. THE Auditor_Agent prompt SHALL call the agent a "bot" where it names itself, and never "mate".

### Requirement 3: Audit skill (C3)

**User Story:** As an operator, I want the audit steps written down once, so that every scheduled run behaves the same.

#### Acceptance Criteria

1. THE Audit_Skill SHALL have front matter with name `kyrbeis-audit` and triggers `ledger`, `tamper`, `verify`, `invoice`, `audit`.
2. THE Audit_Skill SHALL tell the Auditor_Agent to read the ledger list from the app config of kyrbeis-crew.
3. WHEN a ledger is verified and the result is clean, THE Auditor_Agent SHALL POST a clean Check_Result to the Status_Backend and send no notification.
4. WHEN a ledger has findings, THE Auditor_Agent SHALL call prove on the first finding and history on its document.
5. WHEN a ledger has findings, THE Auditor_Agent SHALL write an Incident_Note with ledger, seq, finding kind, expected versus actual, and anchor state, then POST it with the Check_Result.
6. WHEN the Finding_Hash equals the last notified Finding_Hash for that ledger, THE Auditor_Agent SHALL POST the Check_Result and send no notification.
7. WHEN the Finding_Hash differs from the last notified one, THE Auditor_Agent SHALL send one notification and record the new Finding_Hash.
8. IF the verify tool reports incomplete checks, THEN THE Auditor_Agent SHALL record the Check_Result as clean with an "incomplete" note and not as intact without that note.
9. IF the app config lists no ledger, THEN THE Auditor_Agent SHALL finish with no tool calls to Kyrbeis_MCP.

### Requirement 4: Verify cron (C4)

**User Story:** As an operator, I want a schedule that fits my credit budget, so that nightly checks do not drain it.

#### Acceptance Criteria

1. THE Verify_Cron SHALL set name `kyrbeis-verify`, every `21600`, silent `true`, persistent_session `false`, and agent `kyrbeis-auditor`.
2. THE Verify_Cron message SHALL tell the Auditor_Agent to follow the Audit_Skill for every configured ledger.
3. THE README SHALL show how to set the interval to 3600 seconds for a demo.
4. WHERE the cron docs confirm a script cron that calls the Kyrbeis_MCP verify and starts the agent only on a finding, THE Manifest SHALL use that script pattern instead of the agent cron, and the README SHALL say so.
5. IF the script pattern is not confirmed in the docs, THEN THE README SHALL state that each run uses model credits.

### Requirement 5: Status backend (C5)

**User Story:** As the Status_Page, I want a small store of recent results, so that I can draw the cards and the strip.

#### Acceptance Criteria

1. THE Status_Backend SHALL serve GET `/status` and POST `/result` through the gateway proxy and GET `/health`.
2. WHEN a valid Check_Result is posted, THE Status_Backend SHALL store it as JSON in the app data directory and return the stored record.
3. THE Status_Backend SHALL keep the last 48 Check_Results per ledger and drop older ones.
4. WHEN GET `/status` is called, THE Status_Backend SHALL return per ledger the latest result, the list of kept results, the latest Incident_Note, and the last notified Finding_Hash.
5. IF a posted ledger name does not match the Ledger_Name pattern, THEN THE Status_Backend SHALL return status 400 and store nothing.
6. IF a posted body is larger than 16384 bytes or an Incident_Note is longer than 4000 characters, THEN THE Status_Backend SHALL return status 413 and store nothing.
7. IF a posted body has a missing or wrongly typed field, THEN THE Status_Backend SHALL return status 400 and store nothing.
8. THE Status_Backend SHALL bind to 127.0.0.1 only and store no secret, token, or database URL.
9. FOR ALL valid Check_Results, posting then reading SHALL return an equal Check_Result (round trip).
10. WHEN a stored file is unreadable, THE Status_Backend SHALL start with an empty store and keep the bad file under a new name.

### Requirement 6: Status page (C6)

**User Story:** As an operator, I want one page that shows each ledger at a glance, so that I see a change at once.

#### Acceptance Criteria

1. THE Status_Page SHALL show one card per ledger.
2. WHEN a ledger's latest Check_Result is clean, THE Status_Page SHALL show a green card reading "Intact, checked HH:MM".
3. WHEN a ledger's latest Check_Result has findings, THE Status_Page SHALL show a red card reading "Changed without a record: seq N".
4. THE Status_Page SHALL show a strip of exactly 48 cells per ledger, one per check slot, with empty cells for missing checks.
5. THE Status_Page SHALL show the latest Incident_Note.
6. WHEN the user presses "Ask the auditor", THE Status_Page SHALL open a chat with the Auditor_Agent through useChatLauncher.
7. THE Status_Page SHALL call useNavBadge with the number of ledgers that have an open incident.
8. THE Status_Page SHALL use limestone `#e4e5e3`, ink `#14161c`, amber, and scar red.
9. THE Status_Page build SHALL mark react, react-dom, react/jsx-runtime, lucide-react, and `@kirocrew/app-sdk` as external and write `ui/dist/index.mjs`.
10. THE Status_Page SHALL show no claim of prevention.

### Requirement 7: Installer (C7)

**User Story:** As an operator, I want a checked binary download, so that I run the exact kyrbeis-mcp that was released.

#### Acceptance Criteria

1. WHEN the Installer runs, THE Installer SHALL detect the host OS and CPU architecture and download the matching kyrbeis-mcp asset from the GitHub Release of `alienx5499/Kyrbeis`.
2. THE Installer SHALL compare the SHA-256 of the download with the entry in a checksum file kept in this repository.
3. IF the checksum differs or has no entry, THEN THE Installer SHALL delete the download, print an error naming both hashes, and exit non-zero.
4. IF the host OS or architecture has no asset, THEN THE Installer SHALL exit non-zero and name the host.
5. THE Installer SHALL NOT run cargo or build from source.
6. WHEN the checksum matches, THE Installer SHALL place the binary on the install path and mark it executable.

### Requirement 8: Documentation and assets (C8)

**User Story:** As a new user, I want a short README, so that I can install and trust the app in minutes.

#### Acceptance Criteria

1. THE README SHALL state what the Night_Auditor does and what it does not do.
2. THE README SHALL give three install commands: POST `/api/apps/install` with the local path, POST `/api/apps/kyrbeis-crew/enable`, and setting KYRBEIS_API_URL.
3. THE README SHALL explain the cron interval and the Finding_Hash dedupe.
4. THE README SHALL explain that the app is read-only and holds no token.
5. THE README SHALL contain screenshot placeholders for the user to fill.
6. THE README SHALL describe how Kiro was used to build the app.
7. THE app folder SHALL contain a LICENSE file with the MIT text.
8. THE app folder SHALL contain `assets/icon.png` at 256x256 pixels, scaled from the existing logo mark with no generated art.

## Cross-cutting Rules

- R1: No secrets in any file. A secret grep finds none.
- R2: Plain words, no em dashes, in every file.
- R3: No file over 280 lines.
- R4: Tests are written first and the failing run is recorded before the code.
- R5: Every format is checked against the docs before use.
- R6: This spec does not run git init, create a repository, publish a release, or commit.

## Test Names

- pytest: result_round_trips (C5.9), oversized_result_rejected (C5.6), bad_ledger_name_rejected (C5.5).
- vitest: clean_ledger_card_is_green (C6.2), finding_card_shows_seq (C6.3), strip_has_48_cells (C6.4).
- shell: wrong_checksum_fails (C7.3).
- manifest check: unknown_field_fails (C1.10).

## Open Questions

Fields or behaviours not confirmed in the docs. Each needs a decision before the design is final.

1. **validate.py scope.** KiroCrewApps `tools/validate.py` checks the app catalog (registry, editorial, category order), not an `app.json`. It cannot validate this Manifest. C1.8 and C1.9 use a local check plus `kirocrew_client.AppManifest.validate()`.
2. **Script cron fields.** The docs show script crons in the CLI (`--script`, files under `~/.kiro/crew/crons/`) and mention `script` and `timeout` keys in the skill, but no manifest example. Whether the manifest can declare a script cron, and whether it can call an MCP tool, is unconfirmed. C4 uses the agent cron.
3. **`silent` and `persistent_session` in the manifest.** Both appear in the skill and the Dynatrace example, not in the manifest field table. Treated as valid.
4. **mcpServers env substitution.** The docs say the format matches mcp.json but do not show `${VAR}` expansion. C1.4 needs a decision on a placeholder value versus a setup step that writes KYRBEIS_API_URL.
5. **Agent tool names for an app MCP server.** The docs show `@kirocrew-core` only. The tool reference form for `mcpServers.kyrbeis` tools in the agent JSON, and whether `permissions.mcpTools` must list them, is unconfirmed.
6. **permissions.api for backend routes.** The docs show `/api/...` prefixes and a proxy path `/apps/{name}/api/*`. Which prefix the page needs to reach its own backend is unconfirmed.
7. **Cron agent reaching the backend.** The Dynatrace cron reads `data/backend.json` for the port and calls 127.0.0.1. The docs do not show how an agent calls the gateway proxy with the signature. The spec assumes the Dynatrace pattern.
8. **App config store.** `GET/PUT /api/apps/{name}/config` and `configSchema` exist, but the config shape and a settings screen are not documented. The ledger list needs a shape decision.
9. **Local install and onInstall.** The skill says a local-path install does not run `setup.onInstall`. The 3-command README flow must either commit `ui/dist` and the binary step, or add a fourth command to run the Installer.
10. **Icon source.** `assets/web/logo-mark-180.png` does not exist in this workspace. The nearest files are 32 pixel marks under `apps/*/web/public/art/`. A 180 pixel source scaled to 256 is also an upscale. The user must name the source file.
11. **Release asset names and checksum file.** No kyrbeis-mcp release exists yet. The asset naming scheme is undecided.
12. **App location.** The spec assumes `apps/kyrbeis-crew/`.
