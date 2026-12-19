#!/usr/bin/env bash
#
# Builds the extension XPI and the Firefox auto-update manifest.
#
# Reads the version, extension id, and update_url directly from manifest.json so
# there is a single source of truth. Output lands in ./dist and is what
# .github/workflows/release.yml publishes to GitHub Pages (the same host
# referenced by `update_url` in the manifest).
#
# Usage: bash scripts/build.sh  (or ./scripts/build.sh)
set -euo pipefail

cd "$(dirname "$0")/.."

# The files that make up the extension (must be at the XPI archive root).
FILES=(manifest.json content.js popup.html popup.js)

VERSION="$(python3 -c 'import json;print(json.load(open("manifest.json"))["version"])')"
EXT_ID="$(python3 -c 'import json;print(json.load(open("manifest.json"))["browser_specific_settings"]["gecko"]["id"])')"
UPDATE_URL="$(python3 -c 'import json;print(json.load(open("manifest.json"))["browser_specific_settings"]["gecko"]["update_url"])')"

mkdir -p dist
XPI="dist/facebook-feed-blocker-${VERSION}.xpi"

# -j: junk (strip) directory paths so manifest.json sits at the archive root.
# -X: strip extra file attributes for a deterministic archive.
rm -f "$XPI"
zip -j -X "$XPI" "${FILES[@]}"

# The XPI lives next to updates.json on Pages, so derive its link from the
# update_url's directory.
BASE_URL="$(dirname "$UPDATE_URL")"
UPDATE_LINK="${BASE_URL}/${XPI##*/}"

python3 - "$EXT_ID" "$VERSION" "$UPDATE_LINK" <<'PY'
import json, sys
ext_id, version, update_link = sys.argv[1], sys.argv[2], sys.argv[3]
data = {
    "addons": {
        ext_id: {
            "updates": [
                {"version": version, "update_link": update_link}
            ]
        }
    }
}
with open("dist/updates.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)
    f.write("\n")
print("Extension id :", ext_id)
print("Version      :", version)
print("Update link  :", update_link)
PY

# Prevent GitHub Pages from running Jekyll over the published directory so the
# .xpi and .json are served verbatim.
touch dist/.nojekyll

echo "Wrote: ${XPI}"
echo "Wrote: dist/updates.json"
