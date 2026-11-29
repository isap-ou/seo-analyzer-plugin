#!/usr/bin/env bash
# Moves the pin of the seo-aeo-geo-ultimate entry in both marketplace files
# to the latest release of the upstream repository.
#
# Usage: bump-upstream.sh [repo-root]
# Needs: gh (signed in, or GH_TOKEN set), jq, base64, sort -V.
# Output: writes "changed=true|false" and "tag=<tag>" to $GITHUB_OUTPUT when set.
set -euo pipefail

ROOT="${1:-.}"
UPSTREAM="oegeyilmaz9/seo-aeo-geo-ultimate"
PLUGIN="seo-aeo-geo-ultimate"
CLAUDE_FILE="$ROOT/.claude-plugin/marketplace.json"
CODEX_FILE="$ROOT/.agents/plugins/marketplace.json"
TAG_RE='^v[0-9]+\.[0-9]+\.[0-9]+$'

output() {
  if [ -n "${GITHUB_OUTPUT:-}" ]; then
    echo "$1" >> "$GITHUB_OUTPUT"
  fi
}

# 1. The latest release tag. Without releases, the highest vX.Y.Z tag.
tag="$(gh api "repos/$UPSTREAM/releases/latest" --jq .tag_name 2>/dev/null || true)"
if [ -z "$tag" ]; then
  tag="$(gh api "repos/$UPSTREAM/tags?per_page=100" --jq '.[].name' \
    | grep -E "$TAG_RE" | sort -V | tail -n 1 || true)"
fi
if ! [[ "$tag" =~ $TAG_RE ]]; then
  echo "error: no upstream tag of the form vX.Y.Z (got '$tag')" >&2
  exit 1
fi

# 2. The commit of the tag. The commits endpoint dereferences annotated tags.
sha="$(gh api "repos/$UPSTREAM/commits/$tag" --jq .sha)"
if ! [[ "$sha" =~ ^[0-9a-f]{40}$ ]]; then
  echo "error: tag $tag did not resolve to a commit SHA (got '$sha')" >&2
  exit 1
fi

# 3. The current pin in both files.
cur_ref="$(jq -er --arg p "$PLUGIN" '.plugins[] | select(.name == $p) | .source.ref' "$CLAUDE_FILE")"
cur_sha="$(jq -er --arg p "$PLUGIN" '.plugins[] | select(.name == $p) | .source.sha' "$CLAUDE_FILE")"
cur_codex_ref="$(jq -er --arg p "$PLUGIN" '.plugins[] | select(.name == $p) | .source.ref' "$CODEX_FILE")"

echo "upstream latest: $tag ($sha)"
echo "current pin: claude $cur_ref ($cur_sha), codex $cur_codex_ref"

if [ "$cur_ref" = "$tag" ] && [ "$cur_sha" = "$sha" ] && [ "$cur_codex_ref" = "$tag" ]; then
  echo "no change"
  output "changed=false"
  output "tag=$tag"
  exit 0
fi

# 4. Never move the pin back to a lower version.
highest="$(printf '%s\n%s\n' "$cur_ref" "$tag" | sort -V | tail -n 1)"
if [ "$highest" != "$tag" ]; then
  echo "error: upstream latest $tag is lower than the current pin $cur_ref; not moving back" >&2
  exit 1
fi

# 5. The tagged tree must still be the same Claude plugin.
manifest_name="$(gh api "repos/$UPSTREAM/contents/.claude-plugin/plugin.json?ref=$sha" --jq .content \
  | base64 --decode | jq -r .name)"
if [ "$manifest_name" != "$PLUGIN" ]; then
  echo "error: $tag has .claude-plugin/plugin.json name '$manifest_name', expected '$PLUGIN'" >&2
  exit 1
fi

# 6. Write the new pin and check that both files still parse.
update() {
  local file="$1" filter="$2" tmp
  tmp="$(mktemp)"
  jq --arg p "$PLUGIN" --arg tag "$tag" --arg sha "$sha" --indent 2 "$filter" "$file" > "$tmp"
  jq empty "$tmp"
  mv "$tmp" "$file"
}
update "$CLAUDE_FILE" '(.plugins[] | select(.name == $p) | .source) |= (.ref = $tag | .sha = $sha)'
update "$CODEX_FILE" '(.plugins[] | select(.name == $p) | .source) |= (.ref = $tag)'

echo "pinned $PLUGIN to $tag ($sha)"
output "changed=true"
output "tag=$tag"
