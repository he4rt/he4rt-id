import { request } from 'node:http';
import { cookies, go, bad } from './http.mjs';
import { issuer } from './settings.mjs';

const host = new URL(issuer).host;
const internal = (path, headers, method = 'GET', stream) =>
    new Promise((resolve, reject) => {
        const call = request(
            {
                host: '127.0.0.1',
                port: 19440,
                method,
                path,
                headers: { ...headers, host, 'x-forwarded-proto': 'https' },
            },
            resolve,
        );
        call.on('error', reject);
        call.setTimeout(12000, () => call.destroy(Error('Timeout')));
        if (stream) stream.pipe(call);
        else call.end();
    });
export async function proof(cookie = '') {
    const response = await internal('/app/identity-proof', { cookie, accept: 'application/json' });
    let data = '';
    for await (const part of response) data += part;
    if ([302, 401].includes(response.statusCode)) return null;
    if (response.statusCode !== 200) throw Error('Conta indisponível');
    const user = JSON.parse(data);
    if (!Number.isSafeInteger(user.user_id) || user.user_id < 1) throw Error('Conta inválida');
    return user;
}

export async function logout({ req, res, c }) {
    const response = await internal(
        '/app/logout',
        {
            cookie: req.headers.cookie,
            origin: issuer,
            referer: issuer + '/',
            'content-length': '0',
            'x-xsrf-token': decodeURIComponent(c['XSRF-TOKEN'] ?? ''),
        },
        'POST',
    );
    response.resume();
    if (![302, 303].includes(response.statusCode)) throw Error('Logout falhou');
    for (const item of response.headers['set-cookie'] ?? []) res.appendHeader('set-cookie', item);
}

export const isAuth = (path) =>
    /^\/(login|register|app\/logout|app\/two-factor(?:\/totp\/(?:options|verify)|\/verify)?|build\/[\w./-]+|favicon\.svg)$/.test(
        path,
    );
export async function accountProxy(ctx, store, attempt) {
    const { req, res, url, get } = ctx;
    const path = url.pathname;
    if (!isAuth(path) || req.url.split('?')[0] !== path || !['GET', 'POST'].includes(req.method)) return bad(res);
    const guest = path === '/login' || path === '/register';
    const query = attempt ? '?tx=' + attempt.id : '';
    if ((guest || path === '/app/two-factor') && get) {
        const user = await proof(req.headers.cookie);
        if (user && attempt && !store.bind(attempt.id, user.user_id)) return bad(res);
        if (user?.auth_time) {
            if (req.headers['x-inertia']) return res.writeHead(409, { 'X-Inertia-Location': '/app' + query }).end();
            return go(res, '/app' + query);
        }
        if (guest && user) return go(res, '/app/two-factor' + query);
        if (!guest && !user) return go(res, '/login' + query);
    }
    const headers = {};
    for (const field of [
        'cookie',
        'content-length',
        'content-type',
        'accept',
        'accept-encoding',
        'origin',
        'referer',
        'user-agent',
        'x-requested-with',
        'x-xsrf-token',
        'x-csrf-token',
        'x-inertia',
        'x-inertia-version',
        'x-inertia-partial-component',
        'x-inertia-partial-data',
    ]) {
        if (req.headers[field]) headers[field] = req.headers[field];
    }
    const response = await internal(req.url, headers, req.method, req);
    if (!get && guest && attempt && [302, 303].includes(response.statusCode)) {
        const merged = cookies(req.headers.cookie);
        for (const item of response.headers['set-cookie'] ?? []) Object.assign(merged, cookies(item.split(';')[0]));
        const current = await proof(
            Object.entries(merged)
                .map(([k, v]) => k + '=' + v)
                .join('; '),
        );
        if (current && !store.bind(attempt.id, current.user_id)) {
            response.resume();
            return bad(res);
        }
    }
    const outgoing = { ...response.headers };
    if (outgoing.location) {
        const location = new URL(outgoing.location, issuer);
        if (location.origin !== issuer) {
            response.resume();
            return bad(res);
        }
    }
    delete outgoing['referrer-policy'];
    res.writeHead(response.statusCode, outgoing);
    response.pipe(res);
}
