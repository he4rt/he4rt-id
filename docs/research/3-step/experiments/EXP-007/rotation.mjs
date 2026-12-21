import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
    decodeJwt,
    SignJWT,
    importPKCS8,
    jwtVerify,
    createLocalJWKSet,
} from "jose";
import {
    issuer,
    callback,
    basic,
    random,
    signingKey,
    worker,
} from "./fixture.mjs";

const op = worker("issuer");
const replicas = [worker("userinfo"), worker("userinfo")];
const first = signingKey("old"),
    second = signingKey("new");
const secret = random();
async function issue({ kid, pem }) {
    await op.call("activate", { kid, pem });
    const verifier = random();
    const nonce = random();
    const data = {
        client_id: "academy",
        scope: "openid",
        response_type: "code",
        redirect_uri: callback,
        state: random(),
        nonce,
        code_challenge_method: "S256",
        code_challenge: createHash("sha256")
            .update(verifier)
            .digest("base64url"),
    };
    const result = await op.call("authorize", {
        user_id: 1,
        auth_time: Math.floor(Date.now() / 1000),
        data,
    });
    const code = new URL(result.location).searchParams.get("code");
    assert.ok(code);
    const response = await op.call("token", {
        auth: basic(secret),
        data: {
            grant_type: "authorization_code",
            code,
            code_verifier: verifier,
            redirect_uri: callback,
        },
    });
    const { payload } = await jwtVerify(
        response.id_token,
        createLocalJWKSet({ keys: [first.jwk, second.jwk] }),
        { algorithms: ["RS256"], issuer, audience: "academy" },
    );
    assert.ok(payload.nonce === nonce && payload.sub);
    return {
        sub: payload.sub,
        access: response.access_token,
        id: response.id_token,
    };
}
async function publish(...keys) {
    for (const r of replicas)
        assert(
            await r.call("publish", {
                issuer,
                keys: { keys: keys.map((k) => k.jwk) },
            }),
        );
}
async function check(token, sub) {
    for (const r of replicas)
        assert.deepEqual(
            await r.call("verify", { token }),
            sub ? { sub } : { error: "invalid_token" },
        );
}
try {
    assert(await op.call("init", { secret, callback }));
    await publish(first);
    const old = await issue(first);
    await check(old.access, old.sub);
    await publish(first, second);
    await check(old.access, old.sub);
    const next = await issue(second);
    assert.equal(next.sub, old.sub);
    await check(old.access, old.sub);
    await check(next.access, next.sub);
    console.log(
        "OK duas réplicas públicas, duas gerações de access e ID tokens, sujeito estável",
    );
    await check(next.id);
    const access = decodeJwt(next.access);
    const key = await importPKCS8(second.pem, "RS256");
    async function sign(changes, header = {}) {
        return new SignJWT({ ...access, ...changes })
            .setProtectedHeader({
                alg: "RS256",
                kid: second.kid,
                typ: "at+jwt",
                ...header,
            })
            .sign(key);
    }
    await check(await sign({}), next.sub);
    const negatives = [
        [{ aud: issuer + "/outro" }],
        [{ aud: "academy" }],
        [{ iss: "https://other.invalid" }],
        [{ scope: "profile" }],
        [{ sub: "" }],
        [{ sub: "outra-conta" }],
        [{ client_id: "conf" }],
        [{ exp: access.iat - 1 }],
        [{ nbf: access.iat + 600 }],
        [{ cnf: { jkt: "test" } }],
        [{}, { typ: "JWT" }],
        [{}, { kid: "unknown" }],
        [{}, { kid: undefined }],
    ];
    for (const args of negatives) await check(await sign(...args));
    const wrongKey = await importPKCS8(first.pem, "RS256");
    await check(
        await new SignJWT(access)
            .setProtectedHeader({
                alg: "RS256",
                kid: second.kid,
                typ: "at+jwt",
            })
            .sign(wrongKey),
    );
    console.log(
        "OK",
        negatives.length + 2,
        "controles negativos por réplica, incluindo ID token e audiência divergente",
    );
    await publish(second);
    await check(old.access);
    await check(next.access, next.sub);
    console.log("OK retirada controlada da primeira chave");
} finally {
    await Promise.all([op, ...replicas].map((w) => w.close()));
}
