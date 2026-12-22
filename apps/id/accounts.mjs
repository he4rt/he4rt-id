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
export async function proof({ cookie = '', 'user-agent': agent = '' }) {
    const response = await internal('/app/identity-proof', { cookie, 'user-agent': agent, accept: 'application/json' });
    let data = '';
    for await (const part of response) data += part;
    if ([302, 401].includes(response.statusCode)) return null;
    if (response.statusCode !== 200) throw Error('Conta indisponível');
    const user = JSON.parse(data);
    if (
        !Number.isSafeInteger(user.user_id) ||
        user.user_id < 1 ||
        !Number.isSafeInteger(user.identity_version) ||
        user.identity_version < 0 ||
        !(user.auth_time === null || (Number.isSafeInteger(user.auth_time) && user.auth_time > 0))
    )
        throw Error('Conta inválida');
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

// Expose individual resources. The proof and the internal service endpoints stay on loopback.
const nativeRoutes = {
    GET: [
        /^\/app$/,
        /^\/(login|register|forgot-password|reset-password\/[\w-]{43}|favicon\.svg)$/,
        /^\/build\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*$/,
        /^\/app\/(two-factor|account\/(profile|security)|developers)$/,
        /^\/admin\/identity$/,
    ],
    POST: [
        /^\/(login|register|forgot-password|reset-password)$/,
        /^\/app\/(logout|two-factor\/(totp\/)?(options|verify)|developers(\/[1-9]\d*\/secrets)?)$/,
        /^\/admin\/identity\/(accounts\/[1-9]\d*\/(suspensions|reactivations)|clients\/[1-9]\d*\/reviews|keys)$/,
    ],
    PUT: [/^\/app\/account\/(profile|security|avatar)$/],
    DELETE: [
        /^\/app\/account\/grants\/(?:academy|conf|developers|app[a-f0-9]{24})$/,
        /^\/app\/(account\/sessions(\/[0-9a-f]{64})?|developers\/[1-9]\d*)$/,
    ],
};
export const isAuth = (path, method) =>
    Object.hasOwn(nativeRoutes, method) && nativeRoutes[method].some((rule) => rule.test(path));

export async function accountProxy(ctx, store, attempt) {
    const { req, res, url, get } = ctx;
    const path = url.pathname;
    if (!isAuth(path, req.method) || req.url.split('?')[0] !== path) return bad(res);
    const guest = path === '/login' || path === '/register';
    const query = attempt ? '?tx=' + attempt.id : '';
    const verified = path === '/app' || /^\/(admin\/|app\/(account\/|developers))/.test(path);
    const navigate = (to) =>
        req.headers['x-inertia'] ? res.writeHead(409, { 'X-Inertia-Location': to }).end() : go(res, to);
    if (verified || ((guest || path === '/app/two-factor') && get)) {
        const user = await proof(req.headers);
        if (user && attempt && !store.bind(attempt.id, user.user_id)) return bad(res);
        const setup = path === '/app/two-factor' && url.searchParams.get('setup') === '1';
        if (!user && !guest) return navigate('/login' + query);
        if (user && !user.auth_time && (verified || guest)) return navigate('/app/two-factor' + query);
        if (user?.auth_time && !verified && !setup) return navigate('/app' + query);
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
        'x-inertia-partial-except',
        'x-inertia-error-bag',
        'x-inertia-reset',
    ]) {
        if (req.headers[field]) headers[field] = req.headers[field];
    }
    const response = await internal(req.url, headers, req.method, req);
    if (!get && guest && attempt && [302, 303].includes(response.statusCode)) {
        const merged = cookies(req.headers.cookie);
        for (const item of response.headers['set-cookie'] ?? []) Object.assign(merged, cookies(item.split(';')[0]));
        const current = await proof({
            'user-agent': req.headers['user-agent'],
            cookie: Object.entries(merged)
                .map(([k, v]) => k + '=' + v)
                .join('; '),
        });
        if (current && !store.bind(attempt.id, current.user_id)) {
            response.resume();
            return bad(res);
        }
    }
    const outgoing = { ...response.headers };
    for (const header of ['location', 'x-inertia-location', 'x-inertia-redirect']) {
        const value = outgoing[header];
        if (!value) continue;
        const location = URL.parse(value, issuer);
        if (location?.origin !== issuer || location.username || location.password) {
            response.resume();
            return bad(res);
        }
    }
    delete outgoing['referrer-policy'];
    // Inertia's native root view loads its own entry assets and inline bootstrap.
    res.removeHeader('content-security-policy');
    if (path.startsWith('/reset-password/')) res.setHeader('referrer-policy', 'no-referrer');
    res.writeHead(response.statusCode, outgoing);
    response.pipe(res);
}
