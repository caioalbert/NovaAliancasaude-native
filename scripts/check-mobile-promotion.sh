#!/usr/bin/env bash
set -euo pipefail

case "$BASE_REF:$HEAD_REF" in
  homo:dev|homo:release/*|prod:homo)
    if [[ "$HEAD_REPO" == "$GITHUB_REPOSITORY" ]]; then exit 0; fi
    ;;
  dev:feature/*|dev:fix/*|dev:prod|dev:chore/*|dev:release/*|dev:homo) exit 0 ;;
esac
echo "::error::Promoção inválida: $HEAD_REF → $BASE_REF. Veja docs/GITFLOW.md."
exit 1
