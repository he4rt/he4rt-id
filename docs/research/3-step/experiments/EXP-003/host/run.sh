#!/usr/bin/env bash
set -euo pipefail
repo="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
git -C "$repo" archive 8c6790cf92895c27dca6522e22971f305c22d94a | tar -x -C "$work"
cd "$work"
env -i PATH="$PATH" HOME="$HOME" CARGO_TARGET_DIR="$work/target" CARGO_PROFILE_TEST_DEBUG=0 \
  cargo test --locked --offline -j 8 -p panel-app \
    --test account_auth --test account_two_factor --test account_teams
