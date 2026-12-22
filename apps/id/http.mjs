import { pass } from './pass.mjs';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { once } from 'node:events';
import { tls } from './settings.mjs';

export const random = () => randomBytes(32).toString('base64url');
export function cookies(header = '') {
    return Object.fromEntries(
        header
            .split(/;\s*/)
            .filter((v) => v.includes('='))
            .map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]),
    );
}
export const cookie = (name, value, age = 300) =>
    name + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + age;
export const go = (res, location) => res.writeHead(303, { location }).end();
export const html = (res, body, status = 200) =>
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }).end(body);
export const json = (res, body, status = 200) =>
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
export const bad = (res, code = 'invalid_request', status = 400) => json(res, { error: code }, status);
const asset = (path, type) => [readFileSync(new URL(path, import.meta.url)), type];
const assets = new Map([
    ['/identity-pass.svg', [pass, 'image/svg+xml']],
    ['/identity.css', asset('./identity.css', 'text/css')],
    [
        '/identity.woff2',
        asset('./node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'font/woff2'),
    ],
    ['/identity.js', asset('./identity.js', 'text/javascript')],
]);
export async function serve(origin, handler) {
    const { host, port } = new URL(origin);
    const server = createServer({ ...tls(), requestTimeout: 20000 }, async (req, res) => {
        res.setHeader('cache-control', 'no-store');
        res.setHeader('x-frame-options', 'DENY');
        res.setHeader('x-content-type-options', 'nosniff');
        res.setHeader('referrer-policy', 'same-origin');
        if (req.headers.host !== host || !/^\/(?![/\\])/.test(req.url) || req.url.length > 8192) return bad(res);
        try {
            const url = new URL(req.url, origin);
            if (url.origin !== origin || req.url.split('?')[0] !== url.pathname) return bad(res);
            if (req.method === 'GET' && assets.has(url.pathname)) {
                const [data, type] = assets.get(url.pathname);
                return res.writeHead(200, { 'content-type': type, 'cache-control': 'private, max-age=300' }).end(data);
            }
            const c = cookies(req.headers.cookie);
            res.setHeader(
                'content-security-policy',
                "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; img-src 'self' data:",
            );
            return await handler({ req, res, url, c, get: req.method === 'GET' });
        } catch (e) {
            if (res.headersSent) return res.end();
            console.error(
                'Falha ao atender solicitação',
                host,
                e.name,
                e.code ?? '',
                e.stack
                    ?.split('\n')
                    .find((s) => s.includes('file:'))
                    ?.trim(),
            );
            bad(res, 'server_error', 500);
        }
    });
    server.listen(Number(port), '127.0.0.1');
    await once(server, 'listening');
    return server;
}
