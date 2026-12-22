import { timingSafeEqual } from 'node:crypto';
import { isAuth, accountProxy, proof, logout } from './accounts.mjs';
import { random, cookie, html, json, go, bad, params, form } from './http.mjs';
import { origins, secret } from './settings.mjs';
import { landing, central, decision, problem } from './views.mjs';

const txCookie = (id) => '__Host-flow-' + id;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function basic(auth) {
    const match = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(auth ?? '');
    if (!match) return null;
    const bytes = Buffer.from(match[1], 'base64');
    if (bytes.toString('base64') !== match[1]) return null;
    const encoded = bytes.toString('utf8');
    const colon = encoded.indexOf(':');
    if (colon <= 0 || /[&=]/.test(encoded)) return null;
    const id = new URLSearchParams('id=' + encoded.slice(0, colon)).get('id');
    if (!/^[\w.-]{1,128}$/.test(id)) return null;
    return { id, password: encoded.slice(colon + 1) };
}

function rejectClient(res) {
    res.setHeader('www-authenticate', 'Basic realm="He4rt ID"');
    return bad(res, 'invalid_client', 401);
}

async function checkSession(req, res, op) {
    const client = basic(req.headers.authorization);
    if (req.headers.cookie || req.headers.origin || !client || !Object.hasOwn(origins, client.id))
        return rejectClient(res);
    const supplied = Buffer.from(client.password);
    const expected = Buffer.from(secret(client.id));
    if (!expected.length || supplied.length !== expected.length || !timingSafeEqual(supplied, expected))
        return rejectClient(res);
    const data = await form(req);
    if (Object.keys(data).length !== 2 || !uuid.test(data.sub) || !uuid.test(data.session)) return bad(res);
    try {
        const result = await op('session_check', { client_id: client.id, sub: data.sub, session: data.session });
        if (typeof result.active === 'boolean') return json(res, { active: result.active });
    } catch {
        // A failed check must not look like a confirmed logout or an active session.
    }
    return bad(res, 'temporarily_unavailable', 503);
}

const preferences = ['display', 'ui_locales', 'claims_locales', 'acr_values'];
const allowed = [
    ...preferences,
    'response_type',
    'scope',
    'client_id',
    'redirect_uri',
    'state',
    'nonce',
    'code_challenge',
    'code_challenge_method',
    'prompt',
    'max_age',
];
export function parseRequest(data, app) {
    if (!app || app.id !== data.client_id || app.callback !== data.redirect_uri) return 'unsafe';
    if (Object.keys(data).some((k) => !allowed.includes(k))) return 'invalid_request';
    if (data.scope !== 'openid') return 'invalid_scope';
    if (data.response_type !== 'code') return 'unsupported_response_type';
    if (
        Buffer.from(data.code_challenge ?? '', 'base64url').toString('base64url') !== data.code_challenge ||
        !data.state ||
        data.state.length > 512 ||
        !data.nonce ||
        data.nonce.length > 255 ||
        !/^[\w-]{43}$/.test(data.code_challenge ?? '') ||
        data.code_challenge_method !== 'S256'
    )
        return 'invalid_request';
    if (data.max_age !== undefined && !/^\d{1,9}$/.test(data.max_age)) return 'invalid_request';
    if (data.prompt !== undefined && !['login', 'none', 'consent'].includes(data.prompt)) return 'invalid_request';
    return null;
}
function fail(res, data, error) {
    const link = new URL(data.redirect_uri);
    link.searchParams.set('error', error);
    if (data.state) link.searchParams.set('state', data.state);
    return go(res, link.href);
}

export function provider({ store, op, resources, ring, metadata }) {
    let index = 0;
    function invalid(res) {
        return html(
            res,
            problem('Esta tentativa não está mais disponível', 'Volte à aplicação de origem e inicie um novo acesso.'),
            400,
        );
    }
    async function resolve(ctx, item, user, choice) {
        const { res, csrf } = ctx;
        if (!item) return invalid(res);
        const { id, body, client } = item;
        const app = await store.lookup(client);
        const uid = user?.user_id;
        if (!app || !uid || !Number.isSafeInteger(user.auth_time) || !store.bind(id, uid)) return invalid(res);
        if (app.internal && !/^[a-f0-9]{64}$/.test(user.device)) return invalid(res);
        if (item.reauth === 2 && user.auth_time < Math.floor(item.created / 1000)) return invalid(res);
        if (item.reauth === 1) {
            if (choice === 'reauth') {
                await logout(ctx);
                store.restart(id);
                return go(res, '/login?tx=' + id);
            }
            if (choice !== 'deny') return html(res, decision(app, user, csrf, id, 'reauth'));
        }
        const consent =
            body.prompt === 'consent' ||
            store.withdrawn(uid, client) ||
            (!app.internal && !(await store.grants(uid)).includes(client));
        if (consent && !choice && body.prompt !== 'none') return html(res, decision(app, user, csrf, id, 'consent'));
        if (!store.complete(id, uid)) return invalid(res);
        res.appendHeader('set-cookie', cookie(txCookie(id), '', 0));
        if (choice === 'deny') {
            await store.event(uid, 'Acesso recusado', client);
            return fail(res, body, 'access_denied');
        }
        if (consent && body.prompt === 'none') return fail(res, body, 'consent_required');
        if (consent && choice !== 'allow') return invalid(res);
        const { prompt: _prompt, max_age: _age, ...data } = body;
        const result = await op('authorize', {
            user_id: uid,
            identity_version: user.identity_version,
            auth_time: user.auth_time,
            device: app.internal ? user.device : undefined,
            data,
        });
        if (!result.location) return invalid(res);
        const target = new URL(result.location);
        if (
            target.origin + target.pathname !== app.callback ||
            target.searchParams.get('state') !== body.state ||
            !target.searchParams.has('code')
        )
            return invalid(res);
        store.allow(uid, client);
        await store.event(uid, consent ? 'Acesso permitido' : 'Login realizado', client);
        return go(res, target.href);
    }
    return async (ctx) => {
        const { req, res, url, get, c, csrf, post } = ctx;
        const path = url.pathname;
        const address = path === '/.well-known/openid-configuration';
        if (get && path === '/health') return json(res, { ok: true });
        if (get && address) return json(res, metadata);
        if (get && path === '/jwks.json') {
            res.setHeader('cache-control', 'public, max-age=20');
            return json(res, { keys: ring.keys() });
        }
        if (path === '/session/check') return checkSession(req, res, op);
        if (path === '/token') {
            const auth = req.headers.authorization;
            const client = basic(auth);
            if (!client || (await store.lookup(client.id))?.status !== 'active') return rejectClient(res);
            const data = await form(req);
            const result = await op('token', { auth, data });
            if (result.error === 'invalid_client') res.setHeader('www-authenticate', 'Basic realm="He4rt ID"');
            return json(res, result, result.error ? (result.error === 'invalid_client' ? 401 : 400) : 200);
        }
        if (path === '/userinfo' && (get || req.method === 'POST')) {
            const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
            const info = token && (await resources[index++ % resources.length]('verify', { token }));
            if (!info?.sub) {
                res.setHeader('www-authenticate', 'Bearer error="invalid_token"');
                return bad(res, 'invalid_token', 401);
            }
            return json(res, { sub: info.sub });
        }
        if (path === '/authorize') {
            const data = get ? params(url.searchParams) : await form(req);
            const app = await store.lookup(data.client_id ?? '');
            const error = parseRequest(data, app);
            if (error === 'unsafe') return bad(res);
            if (error) return fail(res, data, error);
            // O ambiente oferece apenas a interface pt-BR e um perfil de autenticação por ambiente.
            for (const name of preferences) delete data[name];
            const user = await proof(req.headers);
            const reauth =
                !!user?.auth_time &&
                (data.prompt === 'login' ||
                    (data.max_age !== undefined &&
                        (Number(data.max_age) === 0 || Date.now() / 1000 - user.auth_time > Number(data.max_age))));
            if (data.prompt === 'none' && (!user?.auth_time || reauth)) return fail(res, data, 'login_required');
            const binding = random();
            const id = store.start(data, binding, user?.user_id, reauth);
            res.appendHeader('set-cookie', cookie(txCookie(id), binding));
            if (!user?.auth_time) return go(res, (user ? '/app/two-factor' : '/login') + '?tx=' + id);
            return resolve(ctx, await store.attempt(id, binding), user);
        }
        const tx = url.searchParams.get('tx');
        const item = tx ? await store.attempt(tx, c[txCookie(tx)]) : null;
        if (tx && !item) return invalid(res);
        if (isAuth(path, req.method)) return accountProxy(ctx, store, item);
        if (get && path === '/app' && req.headers['x-inertia']) {
            // Concluir a navegação fora do Inertia antes de consumir a tentativa OIDC.
            return res.writeHead(409, { 'X-Inertia-Location': item ? '/app?tx=' + item.id : '/app' }).end();
        }
        if (!['/', '/app', '/decision', '/logout', '/revoke'].includes(path)) return bad(res, 'not_found', 404);
        const user = await proof(req.headers);
        if (!get) {
            const data = await post();
            if (path === '/logout') {
                if (user) await logout(ctx);
                return go(res, '/');
            }
            if (!user?.auth_time) return invalid(res);
            if (path === '/decision' && item && ['allow', 'deny', 'reauth'].includes(data.choice))
                return resolve(ctx, item, user, data.choice);
            if (path === '/revoke' && (await store.grants(user.user_id)).includes(data.client)) {
                await store.revoke(user.user_id, data.client);
                return go(res, '/app?removed=1');
            }
            return invalid(res);
        }
        if (!user) return item ? invalid(res) : html(res, landing());
        if (!user.auth_time) return go(res, '/app/two-factor' + (item ? '?tx=' + tx : ''));
        if (item) return resolve(ctx, item, user);
        const [clients, recent] = await Promise.all([store.grants(user.user_id), store.recent(user.user_id)]);
        const ids = [...new Set([...clients, ...recent.map((e) => e.client).filter(Boolean)])];
        const apps = new Map(await Promise.all(ids.map(async (id) => [id, await store.lookup(id)])));
        const grants = clients.map((id) => apps.get(id)).filter(Boolean);
        const events = recent.map((e) => ({ ...e, name: apps.get(e.client)?.name ?? 'Aplicação' }));
        return html(res, central(user, grants, events, csrf, url.searchParams.has('removed')));
    };
}
