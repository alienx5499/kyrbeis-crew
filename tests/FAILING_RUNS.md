# Failing runs

First failing line seen per test, before any implementation.

## Task 3.1: installer shell tests (requirements 7.2 to 7.6)

Command: `bash apps/kyrbeis-crew/tests/installer.test.sh` (before `scripts/install.sh` exists). Result: passed=0 failed=5.

| Test | First failing line |
| --- | --- |
| wrong_checksum_fails | installer.test.sh line 70: scripts/install.sh does not exist |
| happy_path_installs_fixture | installer.test.sh line 70: scripts/install.sh does not exist |
| missing_checksum_entry_fails | installer.test.sh line 70: scripts/install.sh does not exist |
| unsupported_host_fails | installer.test.sh line 70: scripts/install.sh does not exist |
| script_contains_no_cargo | installer.test.sh line 70: scripts/install.sh does not exist |

Line 70 is the `require_script` guard, so no test can pass by accident while the script is missing.

## Task 2.1 Status page UI (requirements 6.1 to 6.10)

Command: `pnpm exec vitest run` in `apps/kyrbeis-crew/ui`. Result: 16 failed, 0 passed, before any
implementation. `ui/src/` and `ui/build.mjs` do not exist yet. Tests load each module at run time,
so each test fails on its own. Property tests run 256 cases (`numRuns: 256`).

Shared first failing line for page tests: `Error: Cannot find module '.../ui/src/StatusPage'`
at `tests/support/load.ts:13` (called from `mount`). Same for `src/cardState`,
`src/stripCells`, `src/theme` at `load.ts:14`, `15`, `16`.

| Test | First failing line |
| --- | --- |
| `card > shows one card per ledger` (C6.1) | `tests/card.test.tsx:28`, cannot find `src/StatusPage` |
| `card > clean_ledger_card_is_green` (C6.2) | `tests/card.test.tsx:35`, cannot find `src/StatusPage` |
| `card > finding_card_shows_seq` (C6.3) | `tests/card.test.tsx:44`, cannot find `src/StatusPage` |
| `card > shows the latest incident note` (C6.5) | `tests/card.test.tsx:53`, cannot find `src/StatusPage` |
| `card > makes no claim of prevention` (C6.10) | `tests/card.test.tsx:61`, cannot find `src/StatusPage` |
| `strip > strip_has_48_cells` (C6.4) | `tests/strip.test.tsx:19`, cannot find `src/stripCells` |
| `strip > marks missing checks as empty and puts the newest check first` (C6.4) | `tests/strip.test.tsx:27`, cannot find `src/stripCells` |
| `strip > renders exactly 48 cells inside each ledger card` (C6.4) | `tests/strip.test.tsx:44`, cannot find `src/StatusPage` |
| `hooks > badge count is the number of ledgers with an open incident` (C6.7) | `tests/hooks.test.tsx:26`, cannot find `src/StatusPage` |
| `hooks > badge count is zero when every ledger is clean` (C6.7) | `tests/hooks.test.tsx:34`, cannot find `src/StatusPage` |
| `hooks > Ask the auditor opens a chat ... useChatLauncher` (C6.6) | `tests/hooks.test.tsx:42`, cannot find `src/StatusPage` |
| `theme > uses limestone, ink, amber and scar red` (C6.8) | `tests/theme_build.test.ts:11`, cannot find `src/theme` |
| `build > marks the five host modules external and writes ui/dist/index.mjs` (C6.9) | `tests/theme_build.test.ts:23`, cannot find `ui/build.mjs` |
| `build > exposes a build script in package.json that runs build.mjs` (C6.9) | `tests/theme_build.test.ts:33`, `AssertionError: expected '' to contain 'build.mjs'` |
| `Property 8 > renders intact or the first finding seq` (C6.2, C6.3) | `tests/properties.test.ts:41`, cannot find `src/cardState` |
| `Property 9 > returns 48 cells, newest first, with the rest empty` (C6.4) | `tests/properties.test.ts:62`, cannot find `src/stripCells` |

Contract the tests fix for task 2.2:

- `ui/src/StatusPage.tsx` default export. Reads `useAppApi().get(...)` giving
  `{ ledgers: { <name>: { latest, results, latest_note, last_notified_hash } } }`.
  Test ids: `ledger-card` (with `data-tone` `green` or `red`), `strip-cell`, `incident-note`.
  Button named "Ask the auditor" calls `useChatLauncher()` result with `"kyrbeis-auditor"` first.
  `useNavBadge()` result is called with the count of ledgers whose latest result is not clean.
- `ui/src/cardState.ts` exports `cardState(result)` returning `{ tone, text }`. The time is the
  UTC `HH:MM` of `checked_at`.
- `ui/src/stripCells.ts` exports `stripCells(results)` for results stored oldest first. It returns
  48 cells, newest first, each `{ kind: "clean" | "finding" | "empty" }`.
- `ui/src/theme.ts` exports `limestone`, `ink`, `amber`, `scarRed`.
- `ui/build.mjs` exports `externals` and `outfile` (ends in `dist/index.mjs`), and
  `package.json` `scripts.build` runs it.
- Tests alias `@kirocrew/app-sdk` to `ui/tests/support/app-sdk.ts` in `vitest.config.ts`.
  `pnpm-workspace.yaml` now lists `apps/kyrbeis-crew/ui`.
- Assumption to verify at build: `useChatLauncher()` returns a function taking the agent name first.

## Backend, manifest check, content and docs tests (Node)

The first version was written in Python (pytest and Hypothesis) and every test failed first, with
`ModuleNotFoundError` or a missing file, before its code existed. Kiro Crew runs Node backends too
(`backend.type: "node"`), so the backend, the manifest check and the content, docs and icon tests
were ported to Node built-ins and `node --test`, with fast-check for the properties.

Each ported test was then shown to catch a broken rule (mutation, restored with `/bin/cp -f`):

| Mutation | Test that failed |
|---|---|
| `KEEP = 48` changed to 47 | property: keeps exactly the newest 48 results per ledger |
| ledger name check removed from `validate.mjs` | bad_ledger_name_rejected |
| cron `enabled` set to true, backend `type` set to python | the cron runs the bot every six hours; the backend is the Node status server |
| an unknown top-level field added | property: an unknown top-level field is named |

