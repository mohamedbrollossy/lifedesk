#!/usr/bin/env bash
# Builds the published site from the app source.
#   app/*            -> docs/*   (the site GitHub Pages serves)
#   tools/sw-template.js -> docs/sw.js, with a fresh cache stamp so phones
#                           pick up the new build instead of the cached copy
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)

rm -rf "$ROOT/docs"
mkdir -p "$ROOT/docs"
cp "$ROOT"/app/* "$ROOT/docs/"

cat >> "$ROOT/docs/boot.js" <<'JS'

/* offline copy for the browser */
if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { });
    });
}
JS

# keep GitHub Pages from running the files through Jekyll
: > "$ROOT/docs/.nojekyll"

STAMP=$(date +%s)
sed "s|var CACHE = .lifedesk-[^\x27]*.|var CACHE = 'lifedesk-$STAMP'|" \
    "$ROOT/tools/sw-template.js" > "$ROOT/docs/sw.js"

echo "site built from app/ -> docs/ (cache lifedesk-$STAMP)"
grep -o 'Life Desk [0-9.]* (build [0-9]*)' "$ROOT/docs/boot.js" | head -1
