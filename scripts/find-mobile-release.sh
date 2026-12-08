#!/usr/bin/env bash
set -euo pipefail

# Apenas execuções bem-sucedidas do workflow oficial na branch de homologação.
runs=$(gh run list --repo "$GITHUB_REPOSITORY" --workflow mobile-homo.yml --branch homo \
  --event push --status success --limit 30 --json databaseId,headSha)
tree=$(git rev-parse 'HEAD^{tree}')
dir=$(mktemp -d)

while IFS=$'\t' read -r run sha; do
  [[ "$run" =~ ^[0-9]+$ && "$sha" =~ ^[a-f0-9]{40}$ ]] || continue
  git merge-base --is-ancestor "$sha" HEAD || continue
  [[ "$(git rev-parse "$sha^{tree}")" == "$tree" ]] || continue
  mkdir "$dir/$run"
  gh run download "$run" --repo "$GITHUB_REPOSITORY" --name mobile-release --dir "$dir/$run" || continue
  file="$dir/$run/mobile-release.json"
  jq -e --arg sha "$sha" --arg tree "$tree" '
    .sha == $sha and .tree == $tree and
    (.iosVersion | test("^[0-9]+[.][0-9]+([.][0-9]+)?$")) and
    (.iosBuild | test("^[0-9]+([.][0-9]+){0,2}$")) and
    (.androidVersion | test("^[1-9][0-9]*$"))
  ' "$file" >/dev/null || continue
  jq -r '"ios_version=\(.iosVersion)\nios_build=\(.iosBuild)\nandroid_version=\(.androidVersion)"' "$file" >> "$GITHUB_OUTPUT"
  printf 'Homologação selecionada: %s (%s)\n' "$run" "$sha" >> "$GITHUB_STEP_SUMMARY"
  exit 0
done < <(jq -r '.[] | [.databaseId,.headSha] | @tsv' <<< "$runs")

echo "::error::Nenhum build homologado para o conteúdo exato de prod. Use merge commit de homo para prod e confira o workflow de homologação."
exit 1
