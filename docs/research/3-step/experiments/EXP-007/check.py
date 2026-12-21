"""PostgreSQL exclusivo da prova de rotação. Mesmo digest e verificação do EXP-002."""
import os
from pathlib import Path
import runpy
import secrets
import subprocess

lab = runpy.run_path(str(Path(__file__).resolve().parent.parent / "EXP-002/run.py"))
docker = lab["docker"]
if not docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}").startswith("unix://"):
    raise RuntimeError("Requer Docker local")
password = secrets.token_hex(24)
cid = docker("run", "--detach", "--log-driver=none", "--publish", "127.0.0.1::5432",
             "--env", "POSTGRES_DB=he4rt_lab", "--env", "POSTGRES_PASSWORD",
             lab["IMAGE"], env={**os.environ, "POSTGRES_PASSWORD": password})
try:
    port = lab["ready"](cid)
    url = f"postgres://postgres:{password}@127.0.0.1:{port}/he4rt_lab?sslmode=disable"
    subprocess.run(["node", "rotation.mjs"], check=True, env={**os.environ, "DATABASE_URL": url})
finally:
    docker("rm", "--force", "--volumes", cid)
