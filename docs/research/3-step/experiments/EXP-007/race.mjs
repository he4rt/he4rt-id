// Injetar concorrência na troca iniciada pelo cliente real, sem mudar a requisição.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { worker } from "./fixture.mjs";

export async function dispute(op, signer) {
    const other = worker("issuer"),
        barrier = worker("issuer");
    let request;
    try {
        await other.call("activate", signer);
        return {
            async call(cmd, input) {
                if (cmd !== "token") return op.call(cmd, input);
                assert.ok(!request);
                request = input;
                assert(await barrier.call("lock", { code: input.data.code }));
                const [first, second, blocked] = await Promise.all([
                    op.call(cmd, input),
                    other.call(cmd, input),
                    barrier.call("release"),
                ]);
                assert.equal(blocked, 2);
                assert.deepEqual(
                    [first, second].map((t) => t.error ?? "ok").sort(),
                    ["invalid_grant", "ok"],
                );
                console.log(
                    "OK dois processos no mesmo código da Academy, uma emissão e um invalid_grant",
                );
                return first.error ? second : first;
            },
            close: () => Promise.all([other.close(), barrier.close()]),
            async restart(subject) {
                assert.ok(request);
                const cid = process.env.PG_CONTAINER;
                assert.match(cid, /^[0-9a-f]{64}$/);
                const docker = (...args) =>
                    execFileSync("docker", args, {
                        encoding: "utf8",
                        stdio: ["ignore", "pipe", "ignore"],
                        timeout: 60000,
                    }).trim();
                const sql = (query) =>
                    docker(
                        "exec",
                        cid,
                        "psql",
                        "-XAt",
                        "-U",
                        "postgres",
                        "-d",
                        "he4rt_host",
                        "-c",
                        query,
                    );
                assert.equal(sql("SELECT count(*) FROM teams"), "0");
                assert.equal(sql("SELECT count(*) FROM users"), "3");
                assert.equal(
                    sql(
                        "SELECT count(*) FROM authkestra.lab_grants g JOIN users u ON u.id=g.account_id",
                    ),
                    "1",
                );
                assert.ok(
                    sql("SELECT subject::text FROM authkestra.lab_grants") ===
                        subject,
                );
                docker("restart", cid);
                for (let i = 0; i < 100; i++) {
                    try {
                        if (sql("SELECT 1") === "1") break;
                    } catch {}
                    await wait(100);
                }
                const address = docker("port", cid, "5432/tcp");
                assert.match(address, /^127\.0\.0\.1:\d+$/);
                const url = new URL(process.env.DATABASE_URL);
                url.port = address.split(":")[1];
                process.env.DATABASE_URL = url.href;
                const fresh = worker("issuer");
                try {
                    await fresh.call("activate", signer);
                    assert.equal(
                        (await fresh.call("token", request)).error,
                        "invalid_grant",
                    );
                    assert.deepEqual(await fresh.call("counts"), [1, 1]);
                    assert.equal(
                        sql(
                            "SELECT COUNT(*) FROM authkestra.oauth_codes WHERE used AND expires_at > now()",
                        ),
                        "1",
                    );
                    console.log(
                        "OK PostgreSQL e emissor reiniciados, reuso recusado. Três contas, zero equipes, uma concessão.",
                    );
                } finally {
                    await fresh.close();
                }
            },
        };
    } catch (error) {
        await Promise.all([other.close(), barrier.close()]);
        throw error;
    }
}
