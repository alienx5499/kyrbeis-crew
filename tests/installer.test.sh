#!/usr/bin/env bash
# Installer tests for scripts/install.sh (night-auditor C7, requirements 7.2 to 7.6).
#
# Contract the installer must honour (test seams, all optional in production):
#   KYRBEIS_RELEASE_BASE  base URL of the release downloads (file:// in tests)
#   KYRBEIS_CHECKSUMS     path of the checksum file (default scripts/checksums.txt)
#   HOME                  install target is $HOME/.local/bin/kyrbeis-mcp
# Checksum file lines use shasum format: "<sha256>  <asset name>".
# uname is replaced by a stub on PATH so the host is deterministic.
set -u

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP="$(cd "$HERE/.." && pwd)"
SCRIPT="$APP/scripts/install.sh"
ASSET="kyrbeis-mcp-linux-x86_64"

PASSED=0
FAILED=0
CURRENT=""
FIRST_FAIL=""

fail() {
  # Record the first failing assertion line of the current test.
  if [ -z "$FIRST_FAIL" ]; then
    FIRST_FAIL="line ${BASH_LINENO[0]}: $1"
  fi
}

setup() {
  WORK="$(mktemp -d)"
  mkdir -p "$WORK/release" "$WORK/home" "$WORK/bin"
  printf 'fixture binary for %s\n' "$ASSET" >"$WORK/release/$ASSET"
  GOOD_HASH="$(shasum -a 256 "$WORK/release/$ASSET" | awk '{print $1}')"
  stub_uname Linux x86_64
}

teardown() {
  rm -rf "$WORK"
}

stub_uname() {
  cat >"$WORK/bin/uname" <<EOF
#!/bin/sh
case "\$1" in
  -s) echo "$1" ;;
  -m) echo "$2" ;;
  *) echo "$1" ;;
esac
EOF
  chmod 755 "$WORK/bin/uname"
}

run_installer() {
  # Sets OUT and CODE. Never lets a missing script abort the test run.
  OUT="$(
    HOME="$WORK/home" \
      PATH="$WORK/bin:$PATH" \
      KYRBEIS_RELEASE_BASE="file://$WORK/release" \
      KYRBEIS_CHECKSUMS="$WORK/checksums.txt" \
      bash "$SCRIPT" 2>&1
  )"
  CODE=$?
}

installed() {
  [ -e "$WORK/home/.local/bin/kyrbeis-mcp" ]
}

require_script() {
  [ -f "$SCRIPT" ] || fail "scripts/install.sh does not exist"
}

# 7.3: a checksum that differs deletes the download and names both hashes.
wrong_checksum_fails() {
  require_script
  local wrong
  wrong="$(printf 'not the binary' | shasum -a 256 | awk '{print $1}')"
  printf '%s  %s\n' "$wrong" "$ASSET" >"$WORK/checksums.txt"
  run_installer
  [ "$CODE" -ne 0 ] || fail "exit code was 0 on a wrong checksum"
  case "$OUT" in *"$wrong"*) ;; *) fail "output lacks the expected hash" ;; esac
  case "$OUT" in *"$GOOD_HASH"*) ;; *) fail "output lacks the actual hash" ;; esac
  installed && fail "binary was installed despite a wrong checksum"
  return 0
}

# 7.2 and 7.6: a matching checksum installs an executable binary.
happy_path_installs_fixture() {
  require_script
  printf '%s  %s\n' "$GOOD_HASH" "$ASSET" >"$WORK/checksums.txt"
  run_installer
  [ "$CODE" -eq 0 ] || fail "exit code was $CODE on a matching checksum: $OUT"
  installed || fail "no binary at \$HOME/.local/bin/kyrbeis-mcp"
  [ -x "$WORK/home/.local/bin/kyrbeis-mcp" ] || fail "binary is not executable"
  if installed; then
    cmp -s "$WORK/release/$ASSET" "$WORK/home/.local/bin/kyrbeis-mcp" \
      || fail "installed bytes differ from the fixture"
  fi
  return 0
}

# 7.3: no entry for the asset is treated like a mismatch (fails closed).
missing_checksum_entry_fails() {
  require_script
  : >"$WORK/checksums.txt"
  run_installer
  [ "$CODE" -ne 0 ] || fail "exit code was 0 with no checksum entry"
  case "$OUT" in *"$GOOD_HASH"*) ;; *) fail "output lacks the actual hash" ;; esac
  case "$OUT" in *"$ASSET"*) ;; *) fail "output does not name the asset" ;; esac
  installed && fail "binary was installed with no checksum entry"
  return 0
}

# 7.4: a host with no asset exits non-zero and names the host.
unsupported_host_fails() {
  require_script
  stub_uname FreeBSD riscv64
  printf '%s  %s\n' "$GOOD_HASH" "$ASSET" >"$WORK/checksums.txt"
  run_installer
  [ "$CODE" -ne 0 ] || fail "exit code was 0 on an unsupported host"
  case "$OUT" in *FreeBSD*) ;; *) fail "output does not name the OS" ;; esac
  case "$OUT" in *riscv64*) ;; *) fail "output does not name the CPU" ;; esac
  installed && fail "binary was installed on an unsupported host"
  return 0
}

# 7.5: the script never runs cargo or builds from source.
script_contains_no_cargo() {
  require_script
  if [ -f "$SCRIPT" ]; then
    grep -qi 'cargo' "$SCRIPT" && fail "script mentions cargo"
  fi
  return 0
}

run_test() {
  CURRENT="$1"
  FIRST_FAIL=""
  setup
  "$CURRENT"
  teardown
  if [ -z "$FIRST_FAIL" ]; then
    PASSED=$((PASSED + 1))
    echo "PASS $CURRENT"
  else
    FAILED=$((FAILED + 1))
    echo "FAIL $CURRENT: $FIRST_FAIL"
  fi
}

for t in \
  wrong_checksum_fails \
  happy_path_installs_fixture \
  missing_checksum_entry_fails \
  unsupported_host_fails \
  script_contains_no_cargo; do
  run_test "$t"
done

echo "passed=$PASSED failed=$FAILED"
[ "$FAILED" -eq 0 ]
