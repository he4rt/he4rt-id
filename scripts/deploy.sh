#!/usr/bin/env bash
# Build locally. Run the same recipe over SSH or stage it for a manual run in Forge.
set -euo pipefail

cd "$(dirname "$0")/.."
target=x86_64-unknown-linux-musl
site=/home/forge/id.heartdevs.com
repo=he4rt/he4rt-id

fail() { printf 'He4rt ID: %s\n' "$*" >&2; exit 1; }
remote() { ssh -o BatchMode=yes "$host" "$@"; }
recipe() { remote bash -s -- "$@" < scripts/forge-recipe.sh; }

case "${1:-deploy}" in
    check|rollback|deploy|stage|publish) ;;
    *) fail "Usage: $0 [deploy|stage|publish|check|rollback]" ;;
esac

host=${DEPLOY_HOST:-}
if [[ -z $host && -f .env ]]; then
    host=$(node -p "require('node:util').parseEnv(require('node:fs').readFileSync('.env', 'utf8')).DEPLOY_HOST || ''")
fi
[[ -n $host ]] || fail "Set DEPLOY_HOST in .env or the environment"
[[ $host =~ ^([a-zA-Z0-9_][a-zA-Z0-9_.-]*@)?[a-zA-Z0-9_][a-zA-Z0-9_.-]*$ ]] ||
    fail "DEPLOY_HOST must be an SSH alias or user@hostname"

case "${1:-deploy}" in
    check|rollback) recipe "$1"; exit ;;
esac

commit=$(git rev-parse HEAD)
crate_version=$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)
version="v$crate_version+$(git rev-parse --short HEAD)"
[[ $version =~ ^v[0-9]+\.[0-9]+\.[0-9]+\+[0-9a-f]{7,40}$ ]] || fail "Invalid version"
archive="$version.tar.gz"

require_pushed_clean_tree() {
    [[ -z $(git status --porcelain) ]] || fail "Working tree has uncommitted changes"
    git fetch --quiet origin
    git merge-base --is-ancestor "$commit" origin/main || fail "Push this commit to origin/main first"
    gh repo view "$repo" --json name >/dev/null
    if gh release view "$version" --repo "$repo" >/dev/null 2>&1; then
        fail "GitHub Release $version already exists"
    fi
}

build() {
    echo "Building $version for $target"
    cargo zigbuild --release --locked --target "$target" \
        -p server -p he4rt-id --features he4rt-id/postgres
    npm ci --no-audit --no-fund --silent
    npm run build
    [[ $(git rev-parse HEAD) == "$commit" && -z $(git status --porcelain) ]] || fail "Checkout changed during build"

    mkdir -p dist
    work=$(mktemp -d dist/.build.XXXXXXXX)
    trap 'find "$work" -depth -delete' EXIT
    local stage="$work/$version"
    mkdir -p "$stage/resources"
    cp "${CARGO_TARGET_DIR:-target}/$target/release/he4rt-id" "$stage/he4rt-id"
    ln -s he4rt-id "$stage/server"
    cp -R public lang "$stage/"
    if [[ -e $stage/public/hot ]]; then rm "$stage/public/hot"; fi
    cp -R resources/views "$stage/resources/views"
    tar -C "$work" -czf "dist/$archive" "$version"
    (cd dist && sha256sum "$archive" > "$version.sha256")
}

stage() {
    recipe check
    remote "cd $site && test ! -e pending && test ! -e releases/$version" ||
        fail "Check pending and releases/$version on the server"
    build
    local upload
    upload=$(remote "cd $site && mktemp -d .upload.XXXXXXXX")
    [[ $upload =~ ^\.upload\.[a-zA-Z0-9]{8}$ ]] || fail "Invalid staging path"
    scp -q -o BatchMode=yes "dist/$archive" "dist/$version.sha256" "$host:$site/$upload/"
    remote "set -e; cd $site; exec 9>storage/deploy.lock; flock -n 9
        test ! -e pending && test ! -e releases/$version || exit 1
        echo '$version' > $upload/version
        mv -T $upload pending"
    echo "Staged $version on solitary-purple"
}

publish() {
    (cd dist && sha256sum -c "$version.sha256")
    remote "cd $site && test \"\$(readlink current)\" = releases/$version && cat current/package.sha256" |
        cmp - "dist/$version.sha256" || fail "The active package differs from dist/$archive"
    recipe check
    gh release create "$version" "dist/$archive" "dist/$version.sha256" --repo "$repo" \
        --target "$commit" --title "$version" \
        --notes "He4rt ID Linux x86_64 musl, tested on https://id.heartdevs.com."
}

require_pushed_clean_tree
case "${1:-deploy}" in
    stage) stage ;;
    publish) publish ;;
    deploy)
        stage
        recipe activate "$version"
        publish
        ;;
esac
