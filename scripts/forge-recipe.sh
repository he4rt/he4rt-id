#!/usr/bin/env bash
# He4rt ID | solitary-purple | Run as forge. Without a staged package, check only.
set -euo pipefail

fail() { printf 'He4rt ID: %s\n' "$*" >&2; exit 1; }
[[ $(hostname -s) == solitary-purple && $(id -un) == forge ]] || fail "Wrong server or user"
cd /home/forge/id.heartdevs.com
exec 9>storage/deploy.lock
flock -n 9 || fail "Deployment already in progress"

domain=id.heartdevs.com
web=daemon-1326524:daemon-1326524_00
queue=daemon-1326525:daemon-1326525_00
version_pattern='^v[0-9]+\.[0-9]+\.[0-9]+\+[0-9a-f]{7,40}$'
db=storage/app/database.sqlite
for setting in APP_ENV=production APP_DEBUG=false APP_URL=https://id.heartdevs.com HE4RT_ID=true \
    SERVER_HOST=127.0.0.1 SERVER_PORT=8008 DB_CONNECTION=sqlite \
    'DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc&journal_mode=wal'; do
    grep -Fxq "$setting" .env || fail "Check ${setting%%=*} in .env"
done
grep -q '^APP_KEY=base64:.' .env || fail "Missing APP_KEY"
[[ -s $db && $(stat -c %a .env) == 600 ]] || fail "Check SQLite and .env permissions"

check_http() {
    local base="http://127.0.0.1:$1"
    local -a request=(curl -fsS --max-time 5 -H "Host: $domain" -H 'X-Forwarded-Proto: https')
    "${request[@]}" "$base/up" -o /dev/null || return 1
    [[ $("${request[@]}" "$base/" -o /dev/null -w '%{http_code}') == 200 ]] || return 1
    [[ $("${request[@]}" "$base/admin" -o /dev/null -w '%{redirect_url}') == "https://$domain/login" ]] || return 1
    "${request[@]}" "$base/.well-known/openid-configuration" |
        jq -e --arg issuer "https://$domain" '.issuer == $issuer and .jwks_uri == ($issuer + "/jwks.json")' >/dev/null || return 1
    "${request[@]}" "$base/jwks.json" | jq -e 'any(.keys[]; .kid | length > 0)' >/dev/null
}

check_live() {
    local process pid
    for process in "$web" "$queue"; do
        pid=$(sudo -n supervisorctl status "$process" | awk '$2 == "RUNNING" {print $4}' | tr -d ',') || return 1
        [[ $pid =~ ^[0-9]+$ && /proc/$pid/exe -ef current/server ]] || return 1
    done
    check_http 8008 || return 1
    printf 'He4rt ID OK | %s | web, queue, OIDC, JWKS\n' "$(readlink current)"
}

switch_release() {
    ln -sfn "releases/$1" current.next && mv -T current.next current || return 1
    sudo -n supervisorctl restart "$web" "$queue" || return 1
    for _ in {1..20}; do
        if check_live; then return 0; fi
        sleep 1
    done
    return 1
}

smoke_test() (
    cd "$1"
    SERVER_PORT=8009 ./server >storage/logs/deploy-smoke.log 2>&1 &
    pid=$!
    trap 'kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true' EXIT
    for _ in {1..40}; do
        kill -0 "$pid" || fail "Test server exited, see storage/logs/deploy-smoke.log"
        if curl -fs --max-time 2 http://127.0.0.1:8009/up -o /dev/null; then
            check_http 8009
            kill -0 "$pid"
            exit 0
        fi
        sleep 0.5
    done
    fail "Test server did not start"
)

previous=$(basename "$(readlink current)")
[[ $previous =~ $version_pattern && -x current/server ]] || fail "Invalid current release"
action=${1:-run}
case "$action" in
    check) check_live; exit ;;
    rollback)
        [[ ! -e pending ]] || fail "Resolve the staged package first"
        [[ -L previous ]] || fail "No previous release available"
        version=$(basename "$(readlink previous)")
        [[ $version =~ $version_pattern && -x releases/$version/server ]] || fail "Invalid rollback target"
        ;;
    run|activate)
        if [[ ! -d pending ]]; then
            [[ $action == run ]] || fail "Missing staged package"
            check_live
            exit
        fi
        version=$(cat pending/version)
        [[ $version =~ $version_pattern && $version == "${2:-$version}" ]] || fail "Unexpected release"
        [[ ! -e releases/$version ]] || fail "Release already exists"
        checksum=$(cat "pending/$version.sha256")
        [[ $checksum =~ ^[a-f0-9]{64} && $checksum == "${checksum:0:64}  $version.tar.gz" ]] || fail "Invalid checksum file"
        (cd pending && sha256sum -c "$version.sha256")
        work=$(mktemp -d .deploy.XXXXXXXX)
        trap 'find "$work" -depth -delete' EXIT
        tar --no-same-owner -xzf "pending/$version.tar.gz" -C "$work"
        candidate="$work/$version"
        [[ -x $candidate/server && -s $candidate/public/build/manifest.json && -d $candidate/resources/views ]] ||
            fail "Incomplete package"
        [[ ! -e $candidate/public/hot ]] || fail "Unexpected Vite hot file"
        ln -s ../../.env "$candidate/.env"
        ln -s ../../storage "$candidate/storage"
        cp "pending/$version.sha256" "$candidate/package.sha256"
        (umask 077; sqlite3 "$db" '.timeout 5000' '.backup storage/backups/pre-deploy.next')
        [[ $(sqlite3 -readonly storage/backups/pre-deploy.next 'PRAGMA quick_check') == ok ]] || fail "Invalid backup"
        mv -T storage/backups/pre-deploy.next storage/backups/pre-deploy.sqlite
        (cd "$candidate" && ./server migrate --force --no-interaction)
        smoke_test "$candidate"
        mv -T "$candidate" "releases/$version"
        ;;
    *) fail "Unknown action" ;;
esac

if ! switch_release "$version"; then
    echo "Activation failed. Restoring $previous."
    switch_release "$previous" || fail "Recovery failed. Check Supervisor immediately"
    fail "Previous release restored. Migrations remain applied"
fi
ln -sfn "releases/$previous" previous
if [[ $action != rollback ]]; then
    rm "pending/$version.tar.gz" "pending/$version.sha256" pending/version
    rmdir pending
    # Keep the active and rollback targets even if an older version was reactivated.
    kept=2
    while IFS= read -r -d '' entry; do
        name=${entry#* }
        [[ $name =~ $version_pattern && $name != "$version" && $name != "$previous" ]] || continue
        if (( kept < 5 )); then
            kept=$((kept + 1))
        else
            find "releases/$name" -depth -delete
        fi
    done < <(find releases -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\0' | sort -zrn)
fi
