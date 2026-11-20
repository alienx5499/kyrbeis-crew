#!/usr/bin/env bash
# Installs the prebuilt kyrbeis-mcp binary for this host (night-auditor C7).
# It downloads a release asset, checks its SHA-256 against scripts/checksums.txt
# and only then installs it. It never compiles anything.
#
# Optional overrides (used by tests):
#   KYRBEIS_RELEASE_BASE  base URL of the release downloads
#   KYRBEIS_CHECKSUMS     path of the checksum file
set -u

REPO="alienx5499/Kyrbeis"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE="${KYRBEIS_RELEASE_BASE:-https://github.com/$REPO/releases/latest/download}"
CHECKSUMS="${KYRBEIS_CHECKSUMS:-$HERE/checksums.txt}"
TARGET_DIR="$HOME/.local/bin"
TARGET="$TARGET_DIR/kyrbeis-mcp"

die() {
  echo "kyrbeis install: $1" >&2
  exit 1
}

OS_RAW="$(uname -s)"
CPU="$(uname -m)"
OS="$(printf '%s' "$OS_RAW" | tr '[:upper:]' '[:lower:]')"

case "$OS-$CPU" in
  linux-x86_64 | linux-aarch64 | darwin-x86_64 | darwin-arm64) ;;
  *) die "no prebuilt kyrbeis-mcp for this host: OS $OS_RAW, CPU $CPU" ;;
esac

ASSET="kyrbeis-mcp-$OS-$CPU"

sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  else
    shasum -a 256 "$1" | awk '{print $1}'
  fi
}

TMP="$(mktemp -d)" || die "cannot create a temporary directory"
trap 'rm -rf "$TMP"' EXIT
DOWNLOAD="$TMP/$ASSET"

curl -fsSL "$BASE/$ASSET" -o "$DOWNLOAD" || die "download failed: $BASE/$ASSET"

ACTUAL="$(sha256_of "$DOWNLOAD")"
EXPECTED=""
if [ -f "$CHECKSUMS" ]; then
  EXPECTED="$(awk -v a="$ASSET" '$2 == a {print $1; exit}' "$CHECKSUMS")"
fi

if [ -z "$EXPECTED" ]; then
  rm -f "$DOWNLOAD"
  die "no checksum entry for $ASSET in $CHECKSUMS; actual sha256 of the download: $ACTUAL"
fi

if [ "$EXPECTED" != "$ACTUAL" ]; then
  rm -f "$DOWNLOAD"
  die "checksum mismatch for $ASSET: expected $EXPECTED, actual $ACTUAL"
fi

mkdir -p "$TARGET_DIR" || die "cannot create $TARGET_DIR"
install -m 755 "$DOWNLOAD" "$TARGET" || die "cannot install to $TARGET"
echo "Installed kyrbeis-mcp to $TARGET"
