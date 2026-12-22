import { dispute } from "./race.mjs";
import assert from "node:assert/strict";
import { createServer } from "node:https";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import * as oidc from "openid-client";
import { chromium } from "playwright";
import { bridge, cookie, set, redirect } from "./bridge.mjs";
import {
    academy,
    issuer,
    callback,
    worker,
    signingKey,
    random,
} from "./fixture.mjs";
import { register, verify } from "./browser.mjs";

const op = worker("issuer");
const resource = worker("userinfo");
const secret = Buffer.from(random(), "base64url").toString("hex");
const servers = [];
const tls = { cert: readFileSync("tls.pem"), key: readFileSync("tls.key") };
let stage = "início",
    browser,
    race;
async function serve(origin, handler) {
    const endpoint = new URL(origin);
    const server = createServer(tls, async (req, res) => {
        res.setHeader("cache-control", "no-store");
        res.setHeader("referrer-policy", "no-referrer");
        if (req.headers.host !== endpoint.host) return res.writeHead(400).end();
        try {
            await handler(req, res);
        } catch (error) {
            console.error(
                "Falha no servidor",
                stage,
                error.name,
                error.code ?? "",
                error.error ?? "",
            );
            if (!res.headersSent) res.writeHead(500);
            res.end();
        }
    });
    server.listen(Number(endpoint.port), "127.0.0.1");
    await once(server, "listening");
    servers.push(server);
}

async function relyingParty() {
    const config = await oidc.discovery(
        new URL(issuer),
        "academy",
        { id_token_signed_response_alg: "RS256" },
        oidc.ClientSecretBasic(secret),
        { execute: [oidc.enableNonRepudiationChecks] },
    );
    const metadata = config.serverMetadata();
    assert.equal(metadata.issuer, issuer);
    for (const name of [
        "authorization_endpoint",
        "token_endpoint",
        "jwks_uri",
        "userinfo_endpoint",
    ])
        assert.equal(new URL(metadata[name]).origin, issuer);
    const sessions = new Map(),
        attempts = new Map();
    await serve(academy, async (req, res) => {
        const url = new URL(req.url, academy);
        if (url.pathname === "/start") {
            const key = random();
            const checks = {
                expectedState: oidc.randomState(),
                expectedNonce: oidc.randomNonce(),
                pkceCodeVerifier: oidc.randomPKCECodeVerifier(),
            };
            attempts.set(key, checks);
            res.setHeader("set-cookie", set("__Host-start", key));
            return redirect(
                res,
                oidc.buildAuthorizationUrl(config, {
                    response_type: "code",
                    scope: "openid",
                    state: checks.expectedState,
                    nonce: checks.expectedNonce,
                    redirect_uri: callback,
                    code_challenge_method: "S256",
                    code_challenge: await oidc.calculatePKCECodeChallenge(
                        checks.pkceCodeVerifier,
                    ),
                }).href,
            );
        }
        if (url.pathname === "/callback") {
            const key = cookie(req, "__Host-start");
            const pending = attempts.get(key);
            if (
                !pending ||
                pending.expectedState !== url.searchParams.get("state") ||
                !attempts.delete(key)
            )
                return res.writeHead(400).end();
            const tokens = await oidc.authorizationCodeGrant(
                config,
                url,
                pending,
            );
            const claims = tokens.claims();
            assert.ok(
                claims?.iss === issuer &&
                    claims.sub &&
                    claims.nonce === pending.expectedNonce,
            );
            assert.deepEqual([claims.aud].flat(), ["academy"]);
            const info = await oidc.fetchUserInfo(
                config,
                tokens.access_token,
                claims.sub,
            );
            assert.deepEqual(info, { sub: claims.sub });
            const sid = random();
            sessions.set(sid, JSON.stringify([claims.iss, claims.sub]));
            res.setHeader("set-cookie", set("__Host-app", sid));
            return redirect(res, "/me");
        }
        if (url.pathname === "/me" && sessions.has(cookie(req, "__Host-app")))
            return res.end("Academy");
        res.writeHead(401).end();
    });
    return sessions;
}
async function pageFor(start) {
    const page = await browser.newPage({ ignoreHTTPSErrors: true });
    page.setDefaultTimeout(12000);
    page.on("response", (r) => {
        if (r.status() >= 500)
            console.log("HTTP", r.status(), new URL(r.url()).pathname);
    });
    page.on("pageerror", (e) => console.log("Erro de página", e.name));
    await page.goto(start);
    return page;
}
try {
    const { kid, pem } = signingKey("active");
    await op.call("init", { callback, secret });
    const jwk = await op.call("activate", { kid, pem });
    await resource.call("publish", { issuer, keys: { keys: [jwk] } });
    let offset = 0;
    race = await dispute(op, { kid, pem });
    await serve(
        issuer,
        bridge(race, resource, jwk, () => Date.now() + offset),
    );
    const sessions = await relyingParty();
    browser = await chromium.launch({
        executablePath: "/usr/bin/chromium",
        args: ["--no-sandbox"],
    });
    stage = "controles HTTP";
    const valid = {
        client_id: "academy",
        response_type: "code",
        scope: "openid",
        redirect_uri: callback,
        nonce: random(),
        state: random(),
        code_challenge_method: "S256",
        code_challenge: random(),
    };
    for (const change of [
        { redirect_uri: callback + "/other" },
        { scope: "openid email" },
        { client_id: "another" },
        { code_challenge_method: "plain" },
        { code_challenge: "" },
        { nonce: "" },
    ]) {
        const query = new URLSearchParams({ ...valid, ...change });
        const denial = await fetch(issuer + "/authorize?" + query, {
            redirect: "manual",
        });
        assert.equal(denial.status, 400);
        assert.equal(denial.headers.has("location"), false);
    }
    assert.equal((await fetch(issuer + "/userinfo")).status, 401);
    assert.equal((await fetch(academy + "/me")).status, 401);
    console.log(
        "OK cliente, retorno, escopo, S256 e nonce restritos. Recursos protegidos.",
    );
    stage = "cadastro pela Academy";
    const rp = await pageFor(academy + "/start");
    assert.equal(
        (await rp.request.get(callback + "?state=other&code=unused")).status(),
        400,
    );
    await register(rp);
    assert.equal((await rp.request.get(issuer + "/app")).status(), 403);
    assert.equal(
        (await rp.request.get(issuer + "/app/identity-proof")).status(),
        404,
    );
    assert.deepEqual(await op.call("counts"), [0, 0]);
    console.log("OK MFA incompleto, nenhum código ou concessão");
    stage = "cadastro direto";
    const direct = await pageFor(issuer + "/register");
    await register(direct);
    await verify(direct);
    await direct.waitForURL(issuer + "/account");
    assert.equal(await direct.locator("body").innerText(), "Conta ativa");
    console.log("OK cadastro direto sem equipe e TOTP");
    stage = "troca de conta";
    const [tx] = (await rp.context().cookies(issuer)).filter(
        (c) => c.name === "__Host-oidc",
    );
    const other = (await direct.context().cookies(issuer)).map(
        (c) => c.name + "=" + c.value,
    );
    const changed = await fetch(issuer + "/app", {
        redirect: "manual",
        headers: { cookie: [...other, tx.name + "=" + tx.value].join("; ") },
    });
    assert.equal(changed.status, 400);
    assert.equal(sessions.size, 0);
    assert.deepEqual(await op.call("counts"), [0, 0]);
    console.log("OK sessão de outra conta recusada");
    stage = "retorno à Academy";
    const oldSession = (await rp.context().cookies(issuer))
        .map((c) => c.name + "=" + c.value)
        .join("; ");
    await verify(rp);
    await rp.waitForURL(academy + "/me");
    assert.equal(await rp.locator("body").innerText(), "Academy");
    assert.equal(sessions.size, 1);
    assert.deepEqual(await op.call("counts"), [1, 1]);
    const after = (await rp.context().cookies(issuer)).map(
        (c) => c.name + "=" + c.value,
    );
    const previous = await fetch(issuer + "/account", {
        redirect: "manual",
        headers: { cookie: oldSession },
    });
    assert.equal(previous.status, 403);
    const replay = await fetch(issuer + "/app", {
        redirect: "manual",
        headers: { cookie: [...after, tx.name + "=" + tx.value].join("; ") },
    });
    assert.equal(replay.status, 400);
    console.log(
        "OK Academy com MFA real, state, S256, nonce, RS256, UserInfo e sessão por (iss, sub)",
    );
    stage = "expiração";
    const stale = await pageFor(academy + "/start");
    await register(stale);
    offset = 181000;
    await verify(stale);
    assert.equal(new URL(stale.url()).pathname, "/app");
    assert.ok(
        (await stale.locator("body").innerText()).includes("invalid_request"),
    );
    assert.equal(sessions.size, 1);
    assert.deepEqual(await op.call("counts"), [1, 1]);
    assert.ok(
        !(await stale.context().cookies(issuer)).some(
            (c) => c.name === "__Host-oidc",
        ),
    );
    const renewed = await stale.request.get(
        issuer + "/authorize?" + new URLSearchParams(valid),
        { maxRedirects: 0 },
    );
    assert.equal(renewed.status(), 303);
    assert.equal(renewed.headers().location, "/register");
    console.log(
        "OK tentativa expirada recusada após TOTP válido, nova tentativa permitida",
    );
    stage = "reinício";
    await Promise.all([op.close(), race.close()]);
    await race.restart(JSON.parse([...sessions.values()][0])[1]);
} catch (e) {
    console.error(
        "Falha em",
        stage,
        e.name,
        e.code ?? "",
        e.stack
            ?.split("\n")
            .filter((s) => s.includes("file:"))
            .slice(-2),
    );
    process.exitCode = 1;
} finally {
    await browser?.close();
    for (const server of servers) {
        server.closeAllConnections();
        server.close();
    }
    await Promise.all([op.close(), resource.close(), race?.close()]);
}
