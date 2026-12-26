#!/usr/bin/env bash
# Faz a resolução com o Cargo.lock do starter como ponto de partida, sempre fora do checkout.
set -euo pipefail
starter="$(realpath "${1:?informe a raiz do Sycorax}")"
cd "$(dirname "$0")"
test -f "$starter/crates/panels/panel-app/Cargo.toml"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
export CARGO_TARGET_DIR="$work/target"
base="$starter"
mkdir "$work/pg"
git -C "$base" archive 8c6790cf92895c27dca6522e22971f305c22d94a | tar -x -C "$work/pg"
sed -i 's/"database-sqlite"/"database-postgres"/' "$work/pg/Cargo.toml"
failures=0
for lab in ../EXP-002 ../EXP-001 ../EXP-001/alternativa ../EXP-003 ../EXP-002; do
  path="$(mktemp -d "$work/manifest-XXXXXX")"
  if [[ -d "$lab/src" ]]; then cp -r "$lab/src" "$path/"; else cp -r "$lab/tests" "$path/"; fi
  cp "$starter/Cargo.lock" "$path/"
  python3 - "$lab/Cargo.toml" "$path/Cargo.toml" "$starter" <<'PY'
import sys, json, tomllib
from pathlib import Path
source, target, starter = sys.argv[1:]
package = tomllib.loads(Path(starter, "Cargo.toml").read_text())["package"]["name"]
deps = """
sycorax = { package = %s, path = %s, features = ["postgres"] }
panel-app = { path = %s }
""" % (json.dumps(package), json.dumps(starter), json.dumps(starter + '/crates/panels/panel-app'))
Path(target).write_text(Path(source).read_text().replace('[dependencies]', '[dependencies]'+deps))
PY
  echo "checando $lab com $starter"
  if cargo check --tests --manifest-path "$path/Cargo.toml" -j 4; then
    echo "PASS $lab"
  else
    echo "FAIL $lab"
    failures=$((failures+1))
  fi
  if [[ "$lab" == ../EXP-003 ]]; then starter="$work/pg"; fi
done
exit "$failures"
