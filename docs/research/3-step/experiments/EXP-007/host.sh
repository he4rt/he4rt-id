#!/usr/bin/env bash
# Testa um derivado descartável PostgreSQL. O comando opcional roda dentro da cópia.
set -euo pipefail
exp="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$exp" rev-parse --show-toplevel)"
work="$(mktemp -d)"
trap 'rm -r -- "$work"' EXIT
target="$(realpath -m "${HE4RT_TARGET_DIR:-$work/target}")"
git -C "$repo" archive ae2102fe64da187cb5f93f87ae76d155d08f6f23 | tar -x -C "$work"
cd "$work"
sed -i 's/"database-sqlite"/"database-postgres"/' Cargo.toml
# Manter refresh_database, mas deixar o Laravel ler o PostgreSQL deste ensaio.
sed -i '/("DB_CONNECTION", "sqlite"),/d; /("DATABASE_URL", "sqlite::memory:"),/d' src/testing.rs

env -i PATH="$PATH" HOME="$HOME" CARGO_TARGET_DIR="$target" EXP_DIR="$exp" \
  HE4RT_SKIP_TESTS="${HE4RT_SKIP_TESTS:-0}" bash -s -- "$@" <<'LAB'
set -euo pipefail
umask 077
binary=$(python3 -c 'import tomllib; print(tomllib.load(open("crates/server/Cargo.toml", "rb"))["bin"][0]["name"])')
export HOST_ROOT="$PWD" HOST_BIN="$CARGO_TARGET_DIR/debug/$binary"
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_BUILD_JOBS=8
cargo tree --offline --workspace >/dev/null
echo '96ec905e3a304e543af37301e90e60f23e021162c0f3f338fea6e6da35419352  Cargo.lock' | sha256sum -c -
cargo build --offline --locked -p server

image='postgres@sha256:223efeb196329b55b3b9a13db144956411dbc18e727e59f681c3e0aede6475cf'
[[ "$(docker context inspect --format '{{.Endpoints.docker.Host}}')" == unix://* ]]
password="$(openssl rand -hex 24)"
cid="$(POSTGRES_PASSWORD="$password" docker run --rm -d -p 127.0.0.1::5432 \
  -e POSTGRES_PASSWORD -e POSTGRES_DB=he4rt_host "$image")"
trap 'docker rm -f -v "$cid" >/dev/null' EXIT
export PG_CONTAINER="$cid"
ready() { docker exec "$cid" pg_isready -q -h 127.0.0.1 -U postgres -d he4rt_host; }
for _ in {1..100}; do
    if ready; then break; fi
    sleep 0.25
done
ready
address="$(docker port "$cid" 5432/tcp)"
[[ "$address" =~ ^127\.0\.0\.1:[0-9]+$ ]]
export DB_CONNECTION=postgres DATABASE_URL="postgres://postgres:$password@$address/he4rt_host?sslmode=disable"
key="$(openssl rand -base64 32)"
port="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])')"
export SERVER_HOST=127.0.0.1 SERVER_PORT="$port" APP_URL="http://localhost:$port"
export APP_ENV=testing APP_KEY="base64:$key" APP_DEBUG=false BCRYPT_ROUNDS=4
export SESSION_DRIVER=database SESSION_ENCRYPT=true CACHE_STORE=database FEATURE_STORE=database
export QUEUE_CONNECTION=database MAIL_MAILER=log INERTIA_SSR=false OTEL_SDK_DISABLED=true
cargo laravel migrate
sql() { docker exec "$cid" psql -XAt -v ON_ERROR_STOP=1 -U postgres -d he4rt_host -c "$1"; }
sql 'show server_version'
[[ "$(sql 'SELECT count(*) FROM migrations')" == 14 ]]
[[ "$(sql 'SELECT count(*) FROM users')" == 0 ]]
if [[ "$HE4RT_SKIP_TESTS" != 1 ]]; then
    cargo test --locked --offline -p panel-app \
        --test account_auth --test account_profile --test account_two_factor --test account_teams \
        -- --test-threads=4
    [[ "$(sql "SELECT count(*) FROM pg_database WHERE datname ~ '^he4rt_host_[0-9]+$'")" -gt 0 ]]
    [[ "$(sql 'SELECT count(*) FROM users')" == 0 ]]
fi
if (( $# )); then "$@"; fi
LAB
