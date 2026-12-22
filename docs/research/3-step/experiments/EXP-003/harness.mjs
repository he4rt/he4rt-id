// Fixture exclusiva para testes de loopback. Os botões simulam provas concluídas.
import { createServer } from "node:https";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createInterface } from "node:readline";
import { once } from "node:events";
import { resolve } from "node:path";

const [, , work, mode] = process.argv;
const random = () => randomBytes(32).toString("hex");
const env = { ...process.env, ACADEMY_SECRET: random(), CONF_SECRET: random() };
const issuer = "https://localhost:19443";
const clients = new Map([
    ["academy", 19101],
    ["conf", 19102],
]);
function worker() {
    const op = spawn(resolve(env.CARGO_TARGET_DIR, "debug/he4rt-op-http"), {
        env: { ...env, KEY_DIR: work, MODE: mode },
        stdio: ["pipe", "pipe", "inherit"],
    });
    const queue = [];
    createInterface({ input: op.stdout }).on("line", (line) =>
        queue.shift()?.ok(JSON.parse(line)),
    );
    op.on("exit", () =>
        queue.splice(0).forEach((item) => item.fail(Error("Motor encerrado"))),
    );
    function call(cmd, data, extra = {}) {
        return new Promise((ok, fail) => {
            if (op.exitCode !== null) return fail(Error("Motor indisponível"));
            queue.push({ ok, fail });
            op.stdin.write(JSON.stringify({ cmd, data, ...extra }) + "\n");
        });
    }
    return { call, close: () => op.stdin.end() };
}
const op = worker();
const call = op.call;
const sessions = new Map(),
    attempts = new Map();
const tls = {
    key: readFileSync(work + "/key.pem"),
    cert: readFileSync(work + "/cert.pem"),
};
const server = createServer(tls, async (req, res) => {
    res.setHeader("cache-control", "no-store");
    res.setHeader("referrer-policy", "no-referrer");
    const send = (status, body) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(body));
    };
    const go = (url) => {
        res.writeHead(303, { location: url });
        res.end();
    };
    const button = (name, tx) => {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(
            '<form method="post" action="/' +
                name +
                "?tx=" +
                tx +
                '"><button id="' +
                name +
                '">' +
                name +
                "</button></form>",
        );
    };
    try {
        const { pathname: path, searchParams: q } = new URL(req.url, issuer);
        const cookies = Object.fromEntries(
            (req.headers.cookie || "").split("; ").map((s) => s.split("=")),
        );
        const cookie = (name, v) =>
            name + "=" + v + "; HttpOnly; Secure; SameSite=Lax; Path=/";
        if (path === "/.well-known/openid-configuration")
            return send(200, await call("discovery"));
        if (path === "/jwks.json") return send(200, await call("jwks"));
        if (path === "/token" && req.method === "POST") {
            let body = "";
            for await (const part of req) body += part;
            const response = await call(
                "token",
                Object.fromEntries(new URLSearchParams(body)),
                { auth: req.headers.authorization },
            );
            return send(response.error ? 400 : 200, response);
        }
        if (path === "/userinfo") {
            const result = await call(
                "userinfo",
                (req.headers.authorization || "").replace(/^Bearer /, ""),
            );
            return send(result.error ? 401 : 200, result);
        }
        if (path === "/logout" && req.method === "POST") {
            sessions.delete(cookies.sid);
            res.writeHead(204, { "set-cookie": cookie("sid", "") });
            return res.end();
        }
        let tx = q.get("tx"),
            item = attempts.get(tx);
        const deny = (data, error) => {
            const ret = new URL(data.redirect_uri);
            ret.searchParams.set("error", error);
            if (data.state) ret.searchParams.set("state", data.state);
            go(ret.href);
        };
        const issue = async (data, time) => {
            attempts.delete(tx);
            const result = await call("authorize", data, { time });
            if (result.location) return go(result.location);
            send(400, result);
        };
        if (path === "/authorize") {
            const data = Object.fromEntries(q);
            if (
                !clients.has(data.client_id) ||
                data.redirect_uri !==
                    "http://127.0.0.1:" +
                        clients.get(data.client_id) +
                        "/callback"
            )
                return send(400, { error: "invalid_request" });
            if (data.max_age !== undefined) data.max_age = Number(data.max_age);
            const time = sessions.get(cookies.sid);
            if (!time && data.prompt === "none")
                return deny(data, "login_required");
            if (time && data.prompt !== "consent")
                return await issue(data, time);
            const browser = cookies.browser || random();
            tx = random();
            attempts.set(tx, {
                data,
                browser,
                stage: time ? "deny" : "register",
                until: Date.now() + 90000,
            });
            res.setHeader("set-cookie", cookie("browser", browser));
            return go((time ? "/consent" : "/login") + "?tx=" + tx);
        }
        if (
            !item ||
            item.browser !== cookies.browser ||
            item.until < Date.now()
        )
            return send(400, { error: "expired" });
        if (req.method === "GET") return button(item.stage, tx);
        if (req.method !== "POST" || path !== "/" + item.stage)
            return send(400, { error: "invalid_request" });
        if (path === "/deny") {
            attempts.delete(tx);
            return deny(item.data, "access_denied");
        }
        if (path === "/register") {
            item.stage = "verify";
            return go("/mfa?tx=" + tx);
        }
        const sid = random(),
            time = Math.floor(Date.now() / 1000);
        sessions.delete(cookies.sid);
        sessions.set(sid, time);
        res.setHeader("set-cookie", cookie("sid", sid));
        return await issue(item.data, time);
    } catch {
        if (!res.headersSent) send(500, { error: "fixture_error" });
    }
});
try {
    await call("discovery");
    server.listen(19443, "127.0.0.1");
    await once(server, "listening");
    if (mode === "rotation" || mode === "residual") {
        const { testRotation } = await import("../EXP-004/rotation.mjs");
        const replica = worker();
        try {
            await testRotation(issuer, env, call, replica.call, mode);
        } finally {
            replica.close();
        }
    } else {
        const rp = spawn(process.execPath, ["run.mjs"], {
            cwd: "rp",
            env,
            stdio: "inherit",
        });
        const [status] = await once(rp, "exit");
        process.exitCode = status ?? 1;
    }
} finally {
    server.close();
    server.closeAllConnections();
    op.close();
}
