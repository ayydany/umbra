#!/usr/bin/env bash
# Prints the last release tag and the next one, as `last=` and `next=` lines
# for $GITHUB_OUTPUT. Releases are the `vX.Y.Z` tags; with none yet, the
# first release counts up from v0.0.0. Fails when nothing is new since the
# last release.
#
# Usage: scripts/next-release.sh <major|minor|patch>
set -euo pipefail

bump="${1:?usage: next-release.sh <major|minor|patch>}"

last="$(git tag --list 'v[0-9]*.[0-9]*.[0-9]*' --sort=-v:refname | head -n 1)"
if [[ -n "$last" && -z "$(git rev-list "$last..HEAD")" ]]; then
  echo "Nothing has been merged since $last." >&2
  exit 1
fi

IFS=. read -r major minor patch <<<"${last#v}"
major="${major:-0}" minor="${minor:-0}" patch="${patch:-0}"
case "$bump" in
  major) major=$((major + 1)) minor=0 patch=0 ;;
  minor) minor=$((minor + 1)) patch=0 ;;
  patch) patch=$((patch + 1)) ;;
  *)
    echo "Unknown bump: $bump (use major, minor or patch)." >&2
    exit 1
    ;;
esac

echo "last=$last"
echo "next=v$major.$minor.$patch"
