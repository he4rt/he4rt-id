import { pass } from './pass.mjs';
import { randomBytes, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { once } from 'node:events';
import { tls } from './settings.mjs';

export const random = () => randomBytes(32).toString('base64url');
export const hash = (value) => createHash('sha256').update(value).digest('hex');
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
export function params(search) {
    const values = Object.fromEntries(search);
    if (search.size !== Object.keys(values).length) throw new InputError();
    return values;
}
export class InputError extends Error {}
export async function form(req) {
    if (req.method !== 'POST' || req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded')
        throw new InputError();
    req.setEncoding('utf8');
    let body = '';
    for await (const chunk of req) {
        body += chunk;
        if (body.length > 16384) throw new InputError();
    }
    return params(new URLSearchParams(body));
}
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
            if (url.origin !== origin) return bad(res);
            if (req.method === 'GET' && assets.has(url.pathname)) {
                const [data, type] = assets.get(url.pathname);
                return res.writeHead(200, { 'content-type': type, 'cache-control': 'private, max-age=300' }).end(data);
            }
            const c = cookies(req.headers.cookie);
            if (!/^\/(login|register|app\/two-factor|build|favicon\.svg)(\/|$)/.test(url.pathname)) {
                res.setHeader(
                    'content-security-policy',
                    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; img-src 'self' data:",
                );
            }
            const csrf = c['__Host-proof'] || random();
            if (
                !c['__Host-proof'] &&
                !['/.well-known/openid-configuration', '/jwks.json', '/health', '/token', '/userinfo'].includes(
                    url.pathname,
                )
            )
                res.appendHeader('set-cookie', cookie('__Host-proof', csrf, 7200));
            if (
                req.method === 'POST' &&
                !['/token', '/authorize', '/userinfo'].includes(url.pathname) &&
                req.headers.origin !== origin
            )
                return bad(res, 'forbidden', 403);
            return await handler({
                req,
                res,
                url,
                c,
                csrf,
                get: req.method === 'GET',
                post: async () => {
                    const data = await form(req);
                    if (!c['__Host-proof'] || data.csrf !== csrf) throw new InputError();
                    return data;
                },
            });
        } catch (e) {
            if (res.headersSent) return res.end();
            if (e instanceof InputError) return bad(res);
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
