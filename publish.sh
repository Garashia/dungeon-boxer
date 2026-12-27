#!/usr/bin/env bash
# Creates a fresh PUBLIC repository. Stops on any error and never reuses an existing repository.
set -euo pipefail
if [[ "${1:-}" != "--public" ]]; then
  printf '%s\n' 'Usage: bash publish.sh --public  (publish a new public dungeon-boxer repository and Pages site)'
  exit 2
fi
cd -- "$(dirname -- "$0")"
export GH_HOST=github.com
gh auth status --hostname github.com
login="$(gh api user --jq '.login')"
uid="$(gh api user --jq '.id')"
repo="$login/dungeon-boxer"
folder="$(mktemp -d)"
trap 'rm -rf -- "$folder"' EXIT
mkdir -p "$folder/game"
cp index.html README.md DungeonBoxer-Design.pdf THIRD_PARTY.txt package.json package-lock.json build.mjs .nojekyll .gitignore publish.sh "$folder/"
for name in boxer.js data.js fight.js gloves.js icons.js index.src.html main.js software.js sound.js station.js style.css view.js balance.mjs system.test.mjs RESEARCH.md; do
  cp "game/$name" "$folder/game/"
done
git -C "$folder" init -b main
git -C "$folder" add --all
git -C "$folder" -c user.name="$login" -c user.email="${uid}+${login}@users.noreply.github.com" commit -m 'Release Dungeon Boxer 1.0'
gh repo create "$repo" --public --source "$folder" --remote origin --push --description "Dungeon Boxer | 3D dungeon-crawling boxing RPG · 日本語 / English"
printf '%s' '{"source":{"branch":"main","path":"/"},"build_type":"legacy"}' | gh api --method POST "repos/$repo/pages" --input - --jq '.html_url'
