"""Ensaio isolado com um PostgreSQL efêmero. Somente a contagem sai no terminal."""
import json
import os
from pathlib import Path
import secrets
import subprocess as sp
import tempfile
import time

IMAGE = "postgres@sha256:223efeb196329b55b3b9a13db144956411dbc18e727e59f681c3e0aede6475cf"
ROUNDS = 5


def docker(*args, env=None):
    return sp.check_output(["docker", *args], env=env, text=True, timeout=90).strip()


def ready(cid):
    for _ in range(100):
        # O servidor de inicialização da imagem usa somente o socket Unix.
        if sp.run(["docker", "exec", cid, "pg_isready", "-q", "-h", "127.0.0.1",
                   "-U", "postgres", "-d", "he4rt_lab"], timeout=10).returncode == 0:
            host, port = docker("port", cid, "5432/tcp").split(":")
            assert host == "127.0.0.1"
            return port
        time.sleep(0.2)
    raise RuntimeError("PostgreSQL indisponível")


def experiment(binary, cid, password):
    state = dict(port=ready(cid), password=password, secret=secrets.token_hex(24),
                 pem=sp.check_output(["openssl", "genrsa", "2048"], text=True),
                 nonce=secrets.token_urlsafe(24), verifier=secrets.token_urlsafe(48))

    def start(op, **params):
        proc = sp.Popen([binary], stdin=sp.PIPE, stdout=sp.PIPE, text=True)
        json.dump({**state, "op": op, **params}, proc.stdin)
        proc.stdin.close()
        return proc

    def finish(proc):
        try:
            proc.wait(timeout=30)
            if proc.returncode != 0:
                raise RuntimeError("O worker falhou")
            return json.load(proc.stdout)
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait()
            proc.stdout.close()

    def call(op, **params):
        return finish(start(op, **params))

    print("PostgreSQL", call("init"))
    for _ in range(ROUNDS):
        state.update(nonce=secrets.token_urlsafe(24), verifier=secrets.token_urlsafe(48))
        state["code"] = call("issue")
        barrier = start("hold")
        assert barrier.stdout.readline().strip() == "locked"
        workers = [start("token") for _ in range(2)]
        assert workers[0].pid != workers[1].pid
        assert finish(barrier) == 2
        answers = [finish(worker) for worker in workers]
        assert sorted(a["status"] for a in answers) == ["invalid_grant", "ok"]
        access = next(a["access"] for a in answers if a["status"] == "ok")
        assert call("check", access=access)
    print(f"{ROUNDS} disputas com 2 processos bloqueados na mesma linha. "
          "Em cada uma, 1 emissão, 1 invalid_grant, 1 UserInfo ainda válido.")

    docker("restart", cid)
    state["port"] = ready(cid)
    assert call("token")["status"] == "invalid_grant"
    assert call("check", access=access)
    print("Após reiniciar o banco e os workers, reuso recusado e access token ainda aceito.")

    for changes in [dict(verifier=None), dict(verifier=secrets.token_urlsafe(48)),
                    dict(callback="https://rp.example/outro")]:
        state["code"] = call("issue")
        assert call("token", **changes)["status"] == "invalid_grant"
        assert call("token")["status"] == "invalid_grant"
    print("Verifier ausente ou incorreto e callback diferente recusados. Os códigos foram consumidos.")
    state["code"] = call("issue", ttl=1)
    time.sleep(1.3)
    assert call("token")["status"] == "invalid_grant"
    print("Código expirado recusado.")
    state["code"] = call("issue")
    assert call("token", secret=secrets.token_hex(24))["status"] == "invalid_client"
    assert call("token")["status"] == "ok"
    print("Segredo inválido recusado antes do consumo.")


def main():
    if not __debug__:
        raise RuntimeError("Execute sem otimização de asserts")
    os.chdir(Path(__file__).resolve().parent)
    if docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}").startswith("unix://") is False:
        raise RuntimeError("Este ensaio requer um Docker local")
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(os.environ.get("CARGO_TARGET_DIR", tmp)).resolve()
        sp.run(["cargo", "build", "--locked", "-j4", "--target-dir", target], check=True)
        password = secrets.token_hex(24)
        cid = docker("run", "--detach", "--log-driver=none", "--publish", "127.0.0.1::5432",
                     "--env", "POSTGRES_DB=he4rt_lab", "--env", "POSTGRES_PASSWORD",
                     IMAGE, env={**os.environ, "POSTGRES_PASSWORD": password})
        try:
            experiment(target / "debug/he4rt-pg", cid, password)
        finally:
            docker("rm", "--force", "--volumes", cid)


if __name__ == "__main__":
    main()
