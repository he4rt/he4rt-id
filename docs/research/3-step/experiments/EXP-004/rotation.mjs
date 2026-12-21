// Exercita o contato do RP com o emissor HTTPS e consulta duas réplicas via pipes do harness.
import assert from "node:assert/strict";
import { randomBytes, createHash, createPublicKey, verify } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";

export async function testRotation(issuer, env, primary, secondary, mode) {
    const metadata = await (
        await fetch(issuer + "/.well-known/openid-configuration")
    ).json();
    const auth =
        "Basic " +
        Buffer.from("academy:" + env.ACADEMY_SECRET).toString("base64");
    let enabled = true;
    const issue = async () => {
        if (!enabled) throw new Error("conta suspensa");
        const verifier = randomBytes(48).toString("base64url");
        const data = {
            client_id: "academy",
            scope: "openid",
            response_type: "code",
            redirect_uri: "http://127.0.0.1:19101/callback",
            nonce: randomBytes(16).toString("hex"),
            code_challenge_method: "S256",
            code_challenge: createHash("sha256")
                .update(verifier)
                .digest("base64url"),
        };
        const extra = { time: Math.floor(Date.now() / 1000) };
        for (const policy of [{ prompt: "login" }, { max_age: 0 }]) {
            const result = await primary(
                "authorize",
                { ...data, ...policy },
                extra,
            );
            assert.equal(result.interaction, true);
        }
        const { location } = await primary("authorize", data, extra);
        const code = new URL(location).searchParams.get("code");
        const res = await fetch(metadata.token_endpoint, {
            method: "POST",
            headers: { authorization: auth },
            body: new URLSearchParams({
                code,
                code_verifier: verifier,
                redirect_uri: data.redirect_uri,
                grant_type: "authorization_code",
            }),
        });
        assert.equal(res.status, 200);
        return res.json();
    };
    const first = await issue();
    const resource = async (rpc, token) =>
        (await rpc("userinfo", token.access_token)).sub === "pessoa-teste";
    for (const rpc of [primary, secondary]) assert(await resource(rpc, first));
    if (mode === "residual") {
        assert.equal(first.expires_in, 5);
        const start = Date.now();
        enabled = false;
        await assert.rejects(issue, /conta suspensa/);
        const last = [0, 0],
            refused = [null, null];
        while (Date.now() - start < 10000 && refused.includes(null)) {
            for (const [i, rpc] of [primary, secondary].entries()) {
                const elapsed = Date.now() - start;
                if (await resource(rpc, first)) last[i] = elapsed;
                else refused[i] ??= elapsed;
            }
            await wait(200);
        }
        assert(!refused.includes(null));
        console.log(
            "Suspensão simulada só no emissor, TTL 5s. Últimos aceites (ms)",
            last,
            "primeiras recusas (ms)",
            refused,
        );
        return;
    }
    await primary("rotate");
    const second = await issue();
    const jwks = await (await fetch(metadata.jwks_uri)).json();
    assert.equal(jwks.keys.length, 2);
    for (const token of [first, second]) {
        const [head, body, sig] = token.id_token.split(".");
        const { kid, alg } = JSON.parse(Buffer.from(head, "base64url"));
        assert.equal(alg, "RS256");
        const pub = createPublicKey({
            key: jwks.keys.find((k) => k.kid === kid),
            format: "jwk",
        });
        assert(
            verify(
                "RSA-SHA256",
                Buffer.from(head + "." + body),
                pub,
                Buffer.from(sig, "base64url"),
            ),
        );
        const claims = JSON.parse(Buffer.from(body, "base64url"));
        assert.equal(claims.iss, issuer);
        assert.equal(claims.sub, "pessoa-teste");
        assert.deepEqual([claims.aud].flat(), ["academy"]);
        assert(claims.exp > Date.now() / 1000);
        console.log("ID token válido via JWKS", kid);
    }
    const continuity = async (rpc) =>
        Promise.all([resource(rpc, first), resource(rpc, second)]);
    console.log(
        "UserInfo [antiga,nova], A atualizada, B anterior:",
        await continuity(primary),
        await continuity(secondary),
    );
    await secondary("rotate");
    const final = await Promise.all([
        continuity(primary),
        continuity(secondary),
    ]);
    console.log("UserInfo [antiga,nova], A e B atualizadas:", final);
    assert(final.every((row) => row[1]));
    console.log(
        "Continuidade na sobreposição:",
        final.every((row) => row[0]) ? "confirmada" : "refutada",
    );
}
