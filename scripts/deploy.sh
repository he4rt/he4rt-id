#!/usr/bin/env bash
#
# Build the starter on this machine, ship it to the Forge server, verify it
# there, and archive the verified tarball as a GitHub Release.
#
#   ./scripts/deploy.sh            build, upload, migrate, smoke test, activate, release
#   ./scripts/deploy.sh rollback   point `current` at the previous release and restart
#
# The binary is static (musl), so it does not depend on the server's glibc.
# Migrations are forward-only: a rollback does not undo them.
# See scripts/DEPLOY.md for the server layout and the manual steps.

set -euo pipefail

HOST="${DEPLOY_HOST:?Set DEPLOY_HOST}"
APP_DIR="${DEPLOY_PATH:-/home/forge/starter.danielhe4rt.dev}"
DOMAIN=starter.danielhe4rt.dev
APP_PORT=8006
SMOKE_PORT=8007
KEEP_RELEASES=5
TARGET=x86_64-unknown-linux-musl
BINARY=laravel-rust-starter

FORGE_ORG=3pontos
FORGE_SERVER=1297868
FORGE_DAEMONS=(1315463 1315464)

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

say() { printf '\033[1;35m▸\033[0m %s\n' "$*"; }
fail() { printf '\033[1;31m✗\033[0m %s\n' "$*" >&2; exit 1; }
remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

forge_token() {
    local token
    token="$(grep -E '^FORGE_API_KEY=' .env | cut -d= -f2- | tr -d '"')"
    [[ -n "$token" ]] || fail "FORGE_API_KEY is missing from .env"
    echo "$token"
}

forge_daemon_action() {
    local daemon="$1" action="$2" token="$3"
    curl -fsS -o /dev/null -X POST \
        "https://forge.laravel.com/api/orgs/$FORGE_ORG/servers/$FORGE_SERVER/background-processes/$daemon/actions" \
        -H "Authorization: Bearer $token" -H "Accept: application/json" -H "Content-Type: application/json" \
        -d "{\"action\":\"$action\"}"
}

# Forge refuses to restart a daemon in the Fatal state, so start it instead.
restart_daemons() {
    local token daemon
    token="$(forge_token)"
    for daemon in "${FORGE_DAEMONS[@]}"; do
        forge_daemon_action "$daemon" restart "$token" 2>/dev/null \
            || forge_daemon_action "$daemon" start "$token" \
            || fail "Forge did not restart daemon $daemon"
    done
}

wait_until_healthy() {
    remote "for i in \$(seq 1 40); do curl -fs -o /dev/null http://127.0.0.1:$APP_PORT/up && exit 0; sleep 0.5; done; exit 1"
}

release_version() {
    local crate_version
    crate_version="$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)"
    echo "v${crate_version}+$(git rev-parse --short HEAD)"
}

require_pushed_clean_tree() {
    [[ -z "$(git status --porcelain)" ]] || fail "Working tree has uncommitted changes"
    git fetch --quiet origin
    local head_is_pushed
    head_is_pushed="$(git branch -r --contains HEAD | grep -c 'origin/' || true)"
    [[ "$head_is_pushed" -gt 0 ]] || fail "HEAD is not pushed to origin"
}

build() {
    local version="$1" stage="dist/$1"
    say "Building $version for $TARGET"
    cargo zigbuild --release --locked --target "$TARGET" -p server
    npm ci --no-audit --no-fund --silent
    npm run build

    rm -rf "$stage" && mkdir -p "$stage/resources"
    cp "target/$TARGET/release/$BINARY" "$stage/server"
    cp -r public "$stage/public"
    rm -f "$stage/public/hot"
    cp -r resources/views "$stage/resources/views"
    tar -C dist -czf "dist/$version.tar.gz" "$version"
}

upload_and_verify() {
    local version="$1"
    say "Uploading to $HOST"
    remote "mkdir -p $APP_DIR/releases $APP_DIR/storage"
    scp -q "dist/$version.tar.gz" "$HOST:$APP_DIR/releases/"

    say "Migrating and smoke testing on :$SMOKE_PORT"
    remote bash -s -- "$APP_DIR" "$version" "$SMOKE_PORT" "$DOMAIN" <<'REMOTE'
set -euo pipefail
app_dir="$1" version="$2" port="$3" domain="$4"
cd "$app_dir/releases"
rm -rf "$version"
tar -xzf "$version.tar.gz" && rm "$version.tar.gz"
cd "$version"
ln -s ../../.env .env
ln -s ../../storage storage

./server migrate --force --no-interaction

SERVER_PORT="$port" ./server >/tmp/starter-smoke.log 2>&1 &
pid=$!
trap 'kill $pid 2>/dev/null || true' EXIT
for i in $(seq 1 40); do
    curl -fs -o /dev/null "http://127.0.0.1:$port/up" && break
    sleep 0.5
done
curl -fsS -o /dev/null "http://127.0.0.1:$port/up"

status="$(curl -sS -o /dev/null -w '%{http_code}' -H "Host: $domain" "http://127.0.0.1:$port/")"
[[ "$status" == 200 ]] || { echo "GET / returned $status"; tail -20 /tmp/starter-smoke.log; exit 1; }

redirect="$(curl -sS -o /dev/null -w '%{redirect_url}' -H "Host: $domain" -H 'X-Forwarded-Proto: https' "http://127.0.0.1:$port/admin")"
[[ "$redirect" == https://* ]] || { echo "GET /admin redirected to '$redirect', expected https"; exit 1; }
REMOTE
}

activate() {
    local version="$1" previous
    previous="$(remote "readlink $APP_DIR/current 2>/dev/null || true")"
    say "Activating $version"
    remote "ln -sfn releases/$version $APP_DIR/current.next && mv -T $APP_DIR/current.next $APP_DIR/current"
    restart_daemons

    if wait_until_healthy; then
        return 0
    fi

    if [[ -n "$previous" ]]; then
        say "Health check failed, restoring $previous"
        remote "ln -sfn $previous $APP_DIR/current.next && mv -T $APP_DIR/current.next $APP_DIR/current"
        restart_daemons
    fi
    fail "$version did not answer /up on :$APP_PORT"
}

publish_release() {
    local version="$1"
    say "Publishing GitHub Release $version"
    gh release create "$version" "dist/$version.tar.gz" \
        --target "$(git rev-parse HEAD)" \
        --title "$version" \
        --notes "Static musl build of $(git rev-parse --short HEAD), verified on the Forge server before release."
}

prune_releases() {
    remote "cd $APP_DIR/releases && ls -1t | tail -n +$((KEEP_RELEASES + 1)) | xargs -r rm -rf"
}

deploy() {
    require_pushed_clean_tree
    local version
    version="$(release_version)"
    if gh release view "$version" >/dev/null 2>&1; then
        fail "Release $version already exists. Commit something new or bump Cargo.toml"
    fi

    build "$version"
    upload_and_verify "$version"
    activate "$version"
    publish_release "$version"
    prune_releases
    say "Live: https://$DOMAIN ($version)"
}

rollback() {
    local current previous
    current="$(remote "readlink $APP_DIR/current")"
    previous="$(remote "cd $APP_DIR/releases && ls -1t | grep -A1 -x '$(basename "$current")' | sed -n 2p")"
    [[ -n "$previous" ]] || fail "No previous release to roll back to"

    say "Rolling back $(basename "$current") → $previous"
    remote "ln -sfn releases/$previous $APP_DIR/current.next && mv -T $APP_DIR/current.next $APP_DIR/current"
    restart_daemons
    wait_until_healthy || fail "$previous did not answer /up after rollback"
    say "Live: $previous"
}

case "${1:-deploy}" in
    deploy) deploy ;;
    rollback) rollback ;;
    *) fail "Usage: $0 [deploy|rollback]" ;;
esac
