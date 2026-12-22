#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$work/build}"
cargo build --locked -j 4
openssl req -x509 -newkey rsa:2048 -noenc -days 1 -subj /CN=localhost \
  -addext 'subjectAltName=DNS:localhost' -keyout "$work/key.pem" -out "$work/cert.pem" 2>/dev/null
for kid in first second; do openssl genrsa -out "$work/$kid.pem" 2048; done
export NODE_EXTRA_CA_CERTS="$work/cert.pem"
node harness.mjs "$work" "${1:-browser}"
