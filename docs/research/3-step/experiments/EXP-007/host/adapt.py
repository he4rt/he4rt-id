"""Aplica a instrumentação de MFA somente na cópia PostgreSQL do host.sh."""

import subprocess
from pathlib import Path


def main():
    manifest = Path("Cargo.toml").read_text()
    if Path(".git").exists() or '"database-postgres"' not in manifest or "database-sqlite" in manifest:
        raise SystemExit("Execute na cópia descartável do Sycorax somente com PostgreSQL.")

    patch = Path(__file__).with_name("host.patch").resolve()
    subprocess.run(["git", "apply", "--whitespace=error", str(patch)], check=True)


if __name__ == "__main__":
    main()
