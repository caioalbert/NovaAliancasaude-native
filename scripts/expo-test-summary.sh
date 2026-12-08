#!/usr/bin/env bash
set -euo pipefail
sha=$(git rev-parse HEAD)
sdk=$(jq -er '.dependencies.expo' package.json)

{
  echo '### Pronto para teste no Expo Go'
  echo 'Testes, TypeScript e lint concluídos. O teste no iPhone ainda é manual.'
  printf '\nCommit: `%s` | Expo no projeto: `%s`\n\n' "$sha" "$sdk"
  echo 'Use uma cópia limpa no WSL e um Expo Go compatível com esse SDK.'
  echo '~~~bash'
  echo 'git fetch origin dev'
  printf 'git worktree add --detach "../nova-expo-%.8s" %s\n' "$sha" "$sha"
  printf 'cd "../nova-expo-%.8s"\n' "$sha"
  echo 'npm ci'
  echo 'npx expo start --go --lan'
  echo '~~~'
  echo 'Sem acesso pela LAN? Substitua --lan por --tunnel.'
  echo 'Use conta e API autorizadas para teste; não entre em atendimento real.'
  echo 'Registre o SHA, o aparelho e o resultado no PR da release antes de promover para homo.'
} >> "$GITHUB_STEP_SUMMARY"
