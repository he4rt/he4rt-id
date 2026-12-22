#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export FIXTURE="$(mktemp -d)"
project="exp006-$(basename "$FIXTURE" | tr A-Z a-z | tr -cd a-z0-9)"
compose() { docker compose -p "$project" "$@"; }
cleanup() {
    compose down -v -t 2
    rm -r -- "$FIXTURE" </dev/null
}
trap cleanup EXIT

sha=bddc2777b6e2234632313d137fe2608ac716c5f2
git init -q "$FIXTURE/suite"
git -C "$FIXTURE/suite" fetch -q --depth 1 https://gitlab.com/openid/conformance-suite.git "$sha"
git -C "$FIXTURE/suite" checkout -q --detach "$sha"
uv venv "$FIXTURE/env" --python 3.13
py="$FIXTURE/env/bin/python"
uv pip install --python "$py" -r requirements.txt
CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$FIXTURE/target}" cargo run --quiet --locked -j4 -- "$FIXTURE/public"
mkdir "$FIXTURE/tls"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=id.example.test \
  -addext subjectAltName=DNS:id.example.test -keyout "$FIXTURE/tls/key.pem" \
  -out "$FIXTURE/tls/cert.pem" 2>/dev/null
echo '{"description":"He4rt lab Config OP","server":{"discoveryUrl":"https://id.example.test/.well-known/openid-configuration"}}' > "$FIXTURE/config.json"

compose up -d
ip="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$(compose ps -q proxy)")"
: "${ip:?proxy sem IP}"
export CONFORMANCE_DEV_MODE=true CONFORMANCE_SERVER="https://$ip:8443/" NO_PROXY="$ip"
# Somente no proxy privado do laboratório, com o certificado de desenvolvimento da suíte.
curl -skf --retry 30 --retry-delay 1 --retry-connrefused --max-time 5 \
    "${CONFORMANCE_SERVER}api/currentuser" -o /dev/null
runner="$FIXTURE/suite/scripts/run-test-plan.py"
"$py" "$runner" --list 'oidcc-basic-certification-test-plan[server_metadata=discovery][client_registration=static_client]' "$FIXTURE/config.json"
"$py" "$runner" --no-parallel oidcc-config-certification-test-plan "$FIXTURE/config.json" | tee "$FIXTURE/result"
module=$(awk '/Created test module, new id:/{print $NF}' "$FIXTURE/result")
[[ "$module" =~ ^[A-Za-z0-9_-]+$ ]]
curl -ksSf "${CONFORMANCE_SERVER}api/log/$module" | "$py" -c '
from collections import Counter
import json,sys
events=json.load(sys.stdin)
print(Counter(event.get("result", "event") for event in events))
for event in events:
    if event.get("result")=="INFO":
        print(event.get("src"), event.get("msg"))
'
grep -q 'FINISHED .*PASSED' "$FIXTURE/result"
