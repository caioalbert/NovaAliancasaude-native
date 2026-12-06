#!/usr/bin/env bash
set -euo pipefail

environment=$1
if [[ "$(gh api "repos/$GITHUB_REPOSITORY/environments/$environment" --jq 'any(.protection_rules[]?; .type == "required_reviewers" and (.reviewers | length > 0))')" != true ]]; then
  echo "::error::Configure Required reviewers no ambiente $environment do GitHub antes de publicar."
  exit 1
fi
