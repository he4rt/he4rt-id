#!/usr/bin/env bash
# Use "rotation" para executar só a condição de parada.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
work="$(mktemp -d)"
trap 'rm -r -- "$work"' EXIT
export CARGO_TARGET_DIR="$(realpath -m "${CARGO_TARGET_DIR:-$work/proof}")"
export PROOF_BIN="$CARGO_TARGET_DIR/debug"
npm ci --ignore-scripts --no-fund --no-audit
cargo build --locked -j4
python3 check.py
if [[ "${1:-}" == rotation ]]; then exit 0; fi
bash host.sh bash "$PWD/integrate.sh" "$PROOF_BIN"
