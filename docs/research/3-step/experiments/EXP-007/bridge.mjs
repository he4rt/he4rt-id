// Ponte local com cadastro nativo e uma única autorização por navegador no EXP-007.
import { request } from "node:http";
import { issuer, callback, random } from "./fixture.mjs";

export const cookie = (req, key) =>
    req.headers.cookie
        ?.split("; ")
        .find((field) => field.startsWith(key + "="))
        ?.slice(key.length + 1);
export const set = (name, value) =>
    name + "=" + value + "; Secure; HttpOnly; Path=/; SameSite=Lax";
export const redirect = (res, location) =>
    res.writeHead(303, { location }).end();
const json = (res, status, data) =>
    res
        .writeHead(status, { "content-type": "application/json" })
        .end(JSON.stringify(data));
const invalid = (res) => json(res, 400, { error: "invalid_request" });
const host = new URL(issuer).host;
function sycorax(req, path, probe = false) {
    return new Promise((ok, fail) => {
        const headers = probe
            ? { accept: "application/json", cookie: req.headers.cookie || "" }
            : { ...req.headers };
        for (const key of Object.keys(headers))
            if (key.startsWith("x-forwarded") || key === "forwarded")
                delete headers[key];
        headers.host = host;
        headers["x-forwarded-proto"] = "https";
        const call = request(
            {
                host: "127.0.0.1",
                port: process.env.SERVER_PORT,
                method: probe ? "GET" : req.method,
                path,
                headers,
            },
            ok,
        );
        call.on("error", fail);
        if (probe) call.end();
        else req.pipe(call);
    });
}
async function proof(req) {
    const response = await sycorax(req, "/app/identity-proof", true);
    let body = "";
    for await (const part of response) body += part;
    if (response.statusCode !== 200) return null;
    const { user_id, auth_time } = JSON.parse(body);
    if (!Number.isSafeInteger(user_id) || user_id < 1) return null;
    return { user_id, auth_time };
}

function authorization(params) {
    const data = Object.fromEntries(params);
    if (
        params.size !== 8 ||
        Object.keys(data).length !== 8 ||
        data.client_id !== "academy" ||
        data.redirect_uri !== callback ||
        data.response_type !== "code" ||
        data.scope !== "openid" ||
        data.code_challenge_method !== "S256" ||
        !/^[a-zA-Z0-9_-]{43}$/.test(data.code_challenge ?? "") ||
        !data.state ||
        !data.nonce
    )
        return null;
    return data;
}

export function bridge(op, resource, jwk, now = Date.now) {
    const attempts = new Map();
    return async (req, res) => {
        if (req.headers.host !== host) return invalid(res);
        const url = new URL(req.url, issuer);
        const path = url.pathname;
        const tx = cookie(req, "__Host-oidc");
        for (const [id, attempt] of attempts) {
            if (attempt.expires <= now()) attempts.delete(id);
        }
        const pending = attempts.get(tx);
        if (tx && !pending && path === "/app")
            res.setHeader("set-cookie", set("__Host-oidc", "") + "; Max-Age=0");
        const get = req.method === "GET";
        if (get && path === "/.well-known/openid-configuration")
            return json(res, 200, await op.call("discovery"));
        if (get && path === "/jwks.json")
            return json(res, 200, { keys: [jwk] });
        if (get && path === "/userinfo") {
            const token = /^Bearer ([^ ]+)$/.exec(
                req.headers.authorization || "",
            )?.[1];
            const info = token
                ? await resource.call("verify", { token })
                : { error: "invalid_token" };
            if (info.error)
                res.setHeader(
                    "www-authenticate",
                    'Bearer error="invalid_token"',
                );
            return json(res, info.error ? 401 : 200, info);
        }
        if (req.method === "POST" && path === "/token") {
            let raw = "";
            for await (const part of req) raw += part;
            const form = new URLSearchParams(raw);
            const data = Object.fromEntries(form);
            if (
                form.size !== Object.keys(data).length ||
                data.grant_type !== "authorization_code" ||
                data.redirect_uri !== callback ||
                !data.code ||
                !data.code_verifier ||
                !req.headers.authorization?.startsWith("Basic ")
            )
                return invalid(res);
            const result = await op.call("token", {
                auth: req.headers.authorization,
                data,
            });
            return json(res, result.error ? 400 : 200, result);
        }
        if (get && path === "/authorize") {
            const data = authorization(url.searchParams);
            if (!data || pending) return invalid(res);
            const key = random();
            attempts.set(key, { data, expires: now() + 180_000 });
            res.setHeader("set-cookie", set("__Host-oidc", key));
            return redirect(res, "/register");
        }
        if (
            req.method === "POST" &&
            path === "/register" &&
            tx &&
            (!pending || pending.user_id || pending.expires <= now())
        )
            return invalid(res);
        if (get && path === "/app/two-factor" && tx) {
            const current = await proof(req);
            if (
                !pending ||
                pending.expires <= now() ||
                !current ||
                current.auth_time !== null ||
                pending.user_id !== current.user_id
            )
                return invalid(res);
        }
        if (get && path === "/app") {
            const current = await proof(req);
            if (!current || !Number.isSafeInteger(current.auth_time))
                return res.writeHead(403).end();
            if (!tx) return redirect(res, "/account");
            if (
                !pending ||
                pending.user_id !== current.user_id ||
                pending.expires <= now() ||
                !attempts.delete(tx)
            )
                return invalid(res);
            const response = await op.call("authorize", {
                ...current,
                data: pending.data,
            });
            if (!response.location) return invalid(res);
            const ret = new URL(response.location);
            if (
                ret.origin + ret.pathname !== callback ||
                ret.searchParams.get("state") !== pending.data.state ||
                !ret.searchParams.has("code")
            )
                return invalid(res);
            res.setHeader("set-cookie", set("__Host-oidc", "") + "; Max-Age=0");
            return redirect(res, ret.href);
        }
        if (get && path === "/account") {
            const current = await proof(req);
            return current && Number.isSafeInteger(current.auth_time)
                ? res.end("Conta ativa")
                : res.writeHead(403).end();
        }
        if (
            !/^\/(register|app\/two-factor(?:\/totp\/(?:options|verify))?|build\/[a-zA-Z0-9_./-]+|favicon\.svg)$/.test(
                path,
            ) ||
            req.url.split("?")[0] !== path
        )
            return res.writeHead(404).end();
        const response = await sycorax(req, req.url);
        if (
            req.method === "POST" &&
            path === "/register" &&
            pending &&
            [302, 303].includes(response.statusCode)
        ) {
            const cookies = new Map();
            for (const c of [
                ...(req.headers.cookie ?? "").split("; "),
                ...(response.headers["set-cookie"] ?? []),
            ]) {
                const field = c.split(";")[0];
                if (field.includes("="))
                    cookies.set(field.split("=")[0], field);
            }
            const current = await proof({
                headers: { cookie: [...cookies.values()].join("; ") },
            });
            if (current?.auth_time === null && !pending.user_id)
                pending.user_id = current.user_id;
        }
        res.writeHead(response.statusCode, response.headers);
        response.pipe(res);
    };
}
