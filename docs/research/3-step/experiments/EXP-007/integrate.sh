#!/usr/bin/env bash
set -euo pipefail
test "$PWD" = "$HOST_ROOT"
export PROOF_BIN="$1"
python3 "$EXP_DIR/host/adapt.py"
cargo build --offline --locked -p server
npm ci --no-fund --no-audit --ignore-scripts
npm run build > build.log || { tail -20 build.log; exit 1; }
openssl req -x509 -newkey rsa:2048 -noenc -days 1 -subj /CN=localhost \
  -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1' -keyout tls.key -out tls.pem 2>/dev/null
export NODE_EXTRA_CA_CERTS="$PWD/tls.pem" APP_URL=https://localhost:19443
"$HOST_BIN" > server.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true' EXIT
for i in {1..100}; do
  if curl -fs "http://127.0.0.1:$SERVER_PORT/up" >/dev/null; then break; fi
  sleep .1
done
kill -0 "$pid"
curl -fs "http://127.0.0.1:$SERVER_PORT/up" >/dev/null
node "$EXP_DIR/academy.mjs"
