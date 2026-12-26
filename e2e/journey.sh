#!/usr/bin/env bash
set -euo pipefail
cd "${ORG_E2E_INPUTS:?}"
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
printf '%s\n' '{"oauthAccount":{"accountUuid":"fixture-uuid"}}' > "$fixture/.claude.json"
env -i HOME="$fixture" PATH="$PATH" node refresh.cjs
env -i HOME="$fixture" PATH="$PATH" node forecast.test.js
