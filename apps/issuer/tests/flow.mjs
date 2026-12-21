// Standalone integration test. Only ephemeral signing keys, PostgreSQL and loopback HTTPS.
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import {
    createPublicKey,
    createHash,
    randomBytes,
    generateKeyPairSync,
    verify,
} from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as sleep } from "node:timers/promises";

const random = () => randomBytes(32).toString("base64url");
const dir = mkdtempSync(resolve(tmpdir(), "he4rt-oidc-"));
const processes = [];
const keys = [];
const password = random();
let container,
    server,
    issuer,
    database,
    fetches = 0;
const run = (command, ...args) =>
    execFileSync(command, args, {
        cwd: dir,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 120_000,
        env: { ...process.env, POSTGRES_PASSWORD: password },
    }).trim();
const docker = (...args) => run("docker", ...args);

async function setup() {
    assert.ok(
        docker(
            "context",
            "inspect",
            "--format",
            "{{.Endpoints.docker.Host}}",
        ).startsWith("unix://"),
    );
    const image =
        "postgres@sha256:223efeb196329b55b3b9a13db144956411dbc18e727e59f681c3e0aede6475cf";
    container = docker(
        "run",
        "--rm",
        "-d",
        "-p",
        "127.0.0.1::5432",
        "-e",
        "POSTGRES_PASSWORD",
        image,
    );
    for (let n = 0; n < 100; n++) {
        try {
            docker(
                "exec",
                container,
                "pg_isready",
                "-q",
                "-h",
                "127.0.0.1",
                "-U",
                "postgres",
            );
            break;
        } catch {
            await sleep(150);
        }
    }
    const address = docker("port", container, "5432/tcp");
    assert.match(address, /^127\.0\.0\.1:\d+$/);
    database =
        "postgres://postgres:" +
        password +
        "@" +
        address +
        "/postgres?sslmode=disable";
    run(
        "openssl",
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-noenc",
        "-days",
        "1",
        "-subj",
        "/CN=id.he4rt.localhost",
        "-addext",
        "subjectAltName=DNS:id.he4rt.localhost",
        "-addext",
        "basicConstraints=critical,CA:FALSE",
        "-keyout",
        "tls.key",
        "-out",
        "tls.pem",
    );
    server = createServer(
        {
            key: readFileSync(dir + "/tls.key"),
            cert: readFileSync(dir + "/tls.pem"),
        },
        (req, res) => {
            if (req.url !== "/jwks.json") return res.writeHead(404).end();
            fetches++;
            res.writeHead(200, { "content-type": "application/json" }).end(
                JSON.stringify({ keys }),
            );
        },
    );
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    issuer = "https://id.he4rt.localhost:" + server.address().port;
}
function start(binary) {
    const env = {
        ISSUER: issuer,
        DATABASE_URL: database,
        TLS_CA: dir + "/tls.pem",
    };
    const child = spawn(
        resolve(process.env.CARGO_TARGET_DIR || "target", "debug", binary),
        { env, stdio: ["pipe", "pipe", "inherit"] },
    );
    const lines = createInterface({ input: child.stdout })[
        Symbol.asyncIterator
    ]();
    processes.push(child);
    return async (cmd, args = {}) => {
        child.stdin.write(JSON.stringify({ cmd, ...args }) + "\n");
        const line = await lines.next();
        assert.ok(!line.done, "worker exited");
        return JSON.parse(line.value);
    };
}
function key(kid) {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", {
        modulusLength: 2048,
    });
    keys.push({
        ...publicKey.export({ format: "jwk" }),
        kid,
        alg: "RS256",
        use: "sig",
    });
    return { kid, pem: privateKey.export({ type: "pkcs8", format: "pem" }) };
}
const app = (client_id) => ({
    client_id,
    callback: "https://" + client_id + ".localhost/callback",
    secret: random() + "-_",
});
const academy = app("academy"),
    conf = app("conf");
const auth_time = Math.floor(Date.now() / 1000) - 70;
function basic(client) {
    const escaped = client.secret.replaceAll("-", "%2D").replaceAll("_", "%5F");
    return (
        "Basic " +
        Buffer.from(client.client_id + ":" + escaped).toString("base64")
    );
}
function request(client) {
    const verifier = random();
    const data = {
        client_id: client.client_id,
        redirect_uri: client.callback,
        response_type: "code",
        scope: "openid",
        state: random(),
        nonce: random(),
        code_challenge_method: "S256",
        code_challenge: createHash("sha256")
            .update(verifier)
            .digest("base64url"),
    };
    return { data, verifier };
}
async function authorize(worker, client, user_id = 1) {
    const { data, verifier } = request(client);
    const result = await worker("authorize", { user_id, auth_time, data });
    assert.ok(result.location, result.error);
    const url = new URL(result.location);
    assert.equal(url.origin + url.pathname, client.callback);
    assert.ok(url.searchParams.get("state") === data.state);
    return {
        nonce: data.nonce,
        args: {
            auth: basic(client),
            data: {
                redirect_uri: client.callback,
                code_verifier: verifier,
                code: url.searchParams.get("code"),
                grant_type: "authorization_code",
            },
        },
    };
}
function check(tokens, client, nonce, kid) {
    assert.ok(tokens.id_token && tokens.access_token, tokens.error);
    const [header, payload, sig] = tokens.id_token.split(".");
    const metadata = JSON.parse(Buffer.from(header, "base64url"));
    assert.ok(metadata.alg === "RS256" && metadata.kid === kid);
    const publicKey = createPublicKey({
        key: keys.find((k) => k.kid === kid),
        format: "jwk",
    });
    assert.ok(
        verify(
            "RSA-SHA256",
            Buffer.from(header + "." + payload),
            publicKey,
            Buffer.from(sig, "base64url"),
        ),
    );
    const claims = JSON.parse(Buffer.from(payload, "base64url"));
    assert.ok(claims.nonce === nonce && claims.sub && claims.iss === issuer);
    assert.deepEqual([claims.aud].flat(), [client.client_id]);
    assert.equal(claims.auth_time, auth_time);
    assert.ok(!claims.email && !claims.roles && !tokens.refresh_token);
    return claims.sub;
}
async function exercise() {
    const a = start("issuer"),
        b = start("issuer");
    const old = key("old");
    for (const worker of [a, b]) {
        assert.deepEqual(await worker("init"), { ok: true });
        assert.equal((await worker("activate", old)).kid, old.kid);
    }
    for (const client of [academy, conf])
        assert.deepEqual(await a("register", client), { ok: true });
    const replicas = [start("userinfo"), start("userinfo")];
    const test = async (token, sub) => {
        for (const r of replicas)
            assert.deepEqual(
                await r("verify", { token }),
                sub ? { sub } : { error: "invalid_token" },
            );
    };
    const rejected = request(academy).data;
    rejected.scope = "openid email";
    assert.equal(
        (await a("authorize", { user_id: 1, auth_time, data: rejected })).error,
        "invalid_request",
    );
    assert.deepEqual(await a("grants", { user_id: 1 }), { clients: [] });
    const one = await authorize(a, academy);
    const responses = await Promise.all([
        a("token", one.args),
        b("token", one.args),
    ]);
    assert.deepEqual(responses.map((r) => r.error || "ok").sort(), [
        "invalid_grant",
        "ok",
    ]);
    const first = responses.find((r) => !r.error);
    const sub = check(first, academy, one.nonce, "old");
    await test(first.access_token, sub);
    await test(first.access_token, sub);
    await test(first.id_token);
    assert.equal(fetches, 2);
    console.log(
        "OK authenticated code exchange, one winner, auth_time and nonce, two HTTPS caches",
    );
    const fresh = key("new");
    for (const r of replicas)
        assert.deepEqual(await r("refresh"), {
            ok: true,
            kids: ["old", "new"],
        });
    assert.equal((await b("activate", fresh)).kid, "new");
    const two = await authorize(b, conf);
    const second = await b("token", two.args);
    assert.ok(sub === check(second, conf, two.nonce, "new"));
    await test(first.access_token, sub);
    await test(second.access_token, sub);
    assert.equal(fetches, 4);
    await a("register", academy);
    assert.deepEqual(await a("grants", { user_id: 1 }), {
        clients: ["academy", "conf"],
    });
    console.log(
        "OK same subject, separate client audiences, persistent grants and key overlap",
    );
    const pending = await authorize(a, academy);
    assert.deepEqual(await b("revoke", { user_id: 1, client_id: "academy" }), {
        ok: true,
    });
    await test(first.access_token);
    await test(second.access_token, sub);
    const renewed = await authorize(a, academy);
    assert.equal((await a("token", pending.args)).error, "invalid_grant");
    const third = await b("token", renewed.args);
    assert.ok(check(third, academy, renewed.nonce, "new") === sub);
    await test(third.access_token, sub);
    await test(first.access_token);
    const different = await authorize(a, academy, 2);
    const fourth = await b("token", different.args);
    assert.ok(check(fourth, academy, different.nonce, "new") !== sub);
    assert.deepEqual(await a("grants", { user_id: 2 }), {
        clients: ["academy"],
    });
    assert.deepEqual(await a("disable", { client_id: "conf" }), { ok: true });
    await test(second.access_token);
    await test(third.access_token, sub);
    assert.deepEqual(await a("register", { ...academy, secret: random() }), {
        ok: true,
    });
    await test(third.access_token);
    await test(fourth.access_token);
    console.log(
        "OK revocation, no code/token resurrection after re-consent, account isolation, client disable and credential rotation",
    );
}
try {
    await setup();
    await exercise();
} finally {
    for (const child of processes) child.stdin.end();
    server?.closeAllConnections();
    server?.close();
    if (container) docker("rm", "-f", "-v", container);
    rmSync(dir, { recursive: true, force: true });
}
