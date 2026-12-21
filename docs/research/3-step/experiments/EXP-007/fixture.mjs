import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { resolve } from "node:path";

export const issuer = "https://localhost:19443";
export const academy = "https://127.0.0.1:19101";
export const callback = academy + "/callback";
export const random = () => randomBytes(32).toString("base64url");
export const basic = (secret) =>
    "Basic " + Buffer.from("academy:" + secret).toString("base64");
export const signingKey = (kid) => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", {
        modulusLength: 2048,
    });
    return {
        kid,
        pem: privateKey.export({ type: "pkcs8", format: "pem" }),
        jwk: {
            ...publicKey.export({ format: "jwk" }),
            kid,
            use: "sig",
            alg: "RS256",
        },
    };
};

export function worker(binary) {
    const env =
        binary === "issuer"
            ? { DATABASE_URL: process.env.DATABASE_URL, ISSUER: issuer }
            : {};
    const child = spawn(resolve(process.env.PROOF_BIN, binary), [], {
        env,
        stdio: ["pipe", "pipe", "inherit"],
    });
    const queue = [];
    const lines = createInterface({ input: child.stdout });
    lines.on("line", (line) => queue.shift().ok(JSON.parse(line)));
    let ended = false;
    const closed = new Promise((done) =>
        child.once("close", () => {
            ended = true;
            for (const item of queue.splice(0))
                item.fail(Error("Worker encerrado"));
            done();
        }),
    );
    const call = (cmd, fields = {}) =>
        new Promise((ok, fail) => {
            if (ended) return fail(Error("Worker indisponível"));
            queue.push({ ok, fail });
            child.stdin.write(JSON.stringify({ cmd, ...fields }) + "\n");
        });
    return {
        call,
        close: () => {
            if (!child.stdin.writableEnded) child.stdin.end();
            return closed;
        },
    };
}
