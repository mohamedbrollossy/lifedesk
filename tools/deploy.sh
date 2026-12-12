#!/usr/bin/env bash
# Publishes the site: rebuilds docs/ from app/, commits, pushes to GitHub.
# GitHub Pages serves the main branch's /docs folder.
# The token is read from .github-token (git-ignored) or $GITHUB_TOKEN.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TOKEN=${GITHUB_TOKEN:-$(cat "$ROOT/.github-token" 2>/dev/null || true)}
REPO=mohamedbrollossy/lifedesk

bash "$ROOT/tools/make-web.sh"

cd "$ROOT"
V=$(grep -o 'Life Desk [0-9.]*' docs/boot.js | head -1 | awk '{print $3}')
git add -A app docs android tools README.md .gitignore
git commit -q -m "Life Desk $V" || echo "nothing new to commit"
git push -q "https://x-access-token:${TOKEN}@github.com/$REPO.git" main
echo "pushed Life Desk $V to $REPO (main)"
