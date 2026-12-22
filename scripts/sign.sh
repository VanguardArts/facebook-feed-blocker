#!/usr/bin/env bash
# Sign the extension via addons.mozilla.org (unlisted / self-distributed).
# Requires AMO API credentials:
#   AMO_JWT_ISSUER and AMO_JWT_SECRET from
#   https://addons.mozilla.org/developers/addon/api/key/
set -euo pipefail
cd "$(dirname "$0")/.."

: "${AMO_JWT_ISSUER:?Set AMO_JWT_ISSUER (AMO API key issuer)}"
: "${AMO_JWT_SECRET:?Set AMO_JWT_SECRET (AMO API key secret)}"

# Build a clean staging dir with ONLY the extension files (web-ext packs the
# whole --source-dir, so we must not point it at the repo root).
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
for f in manifest.json content.js popup.html popup.js; do
  cp "$f" "$STAGE/"
done

mkdir -p dist/signed
rm -f dist/signed/*.xpi

npx web-ext sign \
  --source-dir "$STAGE" \
  --api-key "$AMO_JWT_ISSUER" \
  --api-secret "$AMO_JWT_SECRET" \
  --channel unlisted \
  --artifacts-dir dist/signed

# Give the signed artifact a friendly, recognisable filename for release assets.
VERSION="$(python3 -c 'import json;print(json.load(open("manifest.json"))["version"])')"
SIGNED="$(ls -1 dist/signed/*.xpi | head -1)"
cp "$SIGNED" "dist/signed/facebook-feed-blocker-${VERSION}-signed.xpi"

echo "Signed XPI(s) written to dist/signed/"
