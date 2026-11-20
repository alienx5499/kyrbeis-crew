# Implementation Plan: Night Auditor (kyrbeis-crew)

## Overview

Everything lives in `apps/kyrbeis-crew/`. Each area has a test task first, then an implement task. A test task writes the tests, runs them, and records the first failing line (test name and error) in `apps/kyrbeis-crew/tests/FAILING_RUNS.md`. Only then does the implement task start.

Rules for every task: no git init, no repository creation, no release, no commit. No secrets. No em dashes. No file over 280 lines. Property tests run at least 256 cases, name the requirement ID (`# proves C5.9`), and keep counterexample seeds in `tests/regressions/`.

Stop point: run every task before "Final checks", then stop and report. Do not start Final checks. The report lists, per item, the test names with the failing line seen first, the validator output, and every field not confirmed in the docs (design Open Question Resolutions marked "verify at build", plus items 10 and 11).

## Tasks

- [x] 1. Backend (Python, standard library, pytest and Hypothesis)
  - [x] 1.1 Write the failing backend tests
    - Create `tests/backend/` with pytest tests: `result_round_trips`, `oversized_result_rejected`, `bad_ledger_name_rejected`, routes served, loopback bind, empty store shape.
    - Add property tests for Properties 1 to 7: round trip, keep newest 48, rejected input changes nothing, corrupt store recovery, notify only on new Finding_Hash, hash ignores order, incident note complete.
    - Run pytest, confirm failure, and record the first failing line per test name in `tests/FAILING_RUNS.md`.
    - _Requirements: 3.3, 3.5, 3.6, 3.7, 3.8, 5.1, 5.2, 5.3, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10_
  - [x] 1.2 Implement the backend
    - Write `backend/logic.py` (`decide`, `finding_hash`, `incident_note`), `backend/validate.py`, `backend/store.py`, and `backend/status.py` (binds 127.0.0.1, routes `/health`, `/status`, `/result`).
    - Run pytest until green.
    - _Requirements: 3.3, 3.5, 3.6, 3.7, 3.8, 5.1 to 5.10_

- [x] 2. Status page (TypeScript, React, vitest, fast-check)
  - [x] 2.1 Write the failing UI tests
    - Create vitest tests: `clean_ledger_card_is_green`, `finding_card_shows_seq`, `strip_has_48_cells`, badge count, chat launcher call, build externals and output path.
    - Add property tests for Properties 8 and 9.
    - Run vitest, confirm failure, and record the first failing line per test name.
    - _Requirements: 6.1 to 6.10_
  - [x] 2.2 Implement the page and build
    - Write `ui/package.json`, the build script (esbuild, externals from C6.9), `cardState`, `stripCells`, and the page using `useNavBadge` and `useChatLauncher`.
    - Build `ui/dist/index.mjs`. Run vitest and `pnpm lint` until green.
    - _Requirements: 6.1 to 6.10_

- [x] 3. Installer (shell)
  - [x] 3.1 Write the failing installer tests
    - Create shell tests: `wrong_checksum_fails`, happy path with a local fixture, missing checksum entry, unsupported host, script contains no `cargo`.
    - Run them, confirm failure, and record the first failing line per test name.
    - _Requirements: 7.2, 7.3, 7.4, 7.5, 7.6_
  - [x] 3.2 Implement the installer
    - Write `scripts/install.sh` and an empty `scripts/checksums.txt` (fails closed, design item 11).
    - Run the shell tests until green.
    - _Requirements: 7.1 to 7.6_

- [x] 4. Manifest, agent, skill, cron
  - [x] 4.1 Write the failing manifest checks
    - Create tests: `unknown_field_fails`, Property 10, path and semver checks, no secret in manifest, agent lists no `record_fact`, skill front matter and triggers, cron values, README strings.
    - Run them, confirm failure, and record the first failing line per test name.
    - _Requirements: 1.1 to 1.10, 2.1 to 2.6, 3.1, 3.2, 3.9, 4.1 to 4.5_
  - [x] 4.2 Implement the manifest check script
    - Write `scripts/check_manifest.py` with the documented field list, relative path check, semver check, and `AppManifest.validate()` when `kirocrew_client` imports.
    - _Requirements: 1.8, 1.9, 1.10_
  - [x] 4.3 Write the manifest, agent, skill and cron
    - Write `app.json`, `agents/kyrbeis-auditor.json`, `skills/kyrbeis-audit/SKILL.md`, and the `kyrbeis-verify` cron entry.
    - Run the manifest tests and `check_manifest.py`. Save the validator output for the report. List every field not confirmed in the docs.
    - _Requirements: 1.1 to 1.7, 2.1 to 2.6, 3.1 to 3.9, 4.1, 4.2_

- [x] 5. Icon
  - [x] 5.1 Write the failing icon test
    - Test that `assets/icon.png` exists and is 256x256, and that the build script fails with a clear message if no source mark is given.
    - Run it, confirm failure, and record the first failing line.
    - _Requirements: 8.8_
  - [x] 5.2 Make the icon
    - Scale the user's named source mark to 256x256 with no generated art. If no source is named (design item 10), stop this task, leave the test failing, and report it.
    - _Requirements: 8.8_

- [x] 6. README and LICENSE
  - [x] 6.1 Write the failing README and LICENSE tests
    - Test that README covers C8.1 to C8.6 and C4.3 to C4.5 (what it does and does not do, install commands including the installer step, cron interval, hash dedupe, read-only, screenshot placeholders, how Kiro was used), and that LICENSE holds the MIT text.
    - Run them, confirm failure, and record the first failing line.
    - _Requirements: 4.3, 4.4, 4.5, 8.1 to 8.7_
  - [x] 6.2 Write README.md and LICENSE
    - Say "cannot be changed without being detected" and "once confirmed". State that each cron run uses model credits.
    - Run the tests until green.
    - _Requirements: 4.3, 4.4, 4.5, 8.1 to 8.7_

- [x] 7. Checkpoint before Final checks
  - Stop here. Write the report: per item, test names with the failing line seen first, the validator output, and every field not confirmed in the docs. Do not start task 8.

- [x] 8. Final checks
  - Run `scripts/check_manifest.py` and record its output.
  - Run pytest, vitest, and the UI build.
  - Check that no file is over 280 lines.
  - Grep the app folder for secrets and em dashes.
  - Run the Reviewer agent on the app folder and fix each violation it reports.
  - _Requirements: R1, R2, R3, R4, R5, R6_

## Notes

- Tasks 1 to 6 hold the tests as required work, not optional.
- Task 8 is not run until the user asks after the report from task 7.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1", "3.1", "4.1", "5.1", "6.1"] },
    { "id": 1, "tasks": ["1.2", "2.2", "3.2", "4.2", "5.2"] },
    { "id": 2, "tasks": ["4.3"] },
    { "id": 3, "tasks": ["6.2"] }
  ]
}
```
