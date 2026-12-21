import { discover } from '../products/oidc.mjs';
import { issuer, origins, secret } from './settings.mjs';
import { bad, cookie, go, hash, html, random } from './http.mjs';
import { developers, problem } from './views.mjs';

const origin = origins.developers;
const session = '__Host-console';
const flow = (state) => '__Host-console-' + state;
export function callbackAllowed(value) {
    if (!value || value.includes('?') || value.includes('#') || value.length > 500 || !URL.canParse(value))
        return false;
    const u = new URL(value);
    return (
        u.protocol === 'https:' &&
        !u.hash &&
        !u.search &&
        !u.username &&
        !u.password &&
        value === u.href &&
        ![issuer, ...Object.values(origins)].some((base) => new URL(base).hostname === u.hostname)
    );
}
export function consoleApp(store) {
    const sessions = new Map(),
        attempts = new Map();
    let client;
    async function rp() {
        return (client ??= await discover({ origin, issuer, product: 'developers', secret: secret('developers') }));
    }
    return async ({ url, get, res, c, csrf, post }) => {
        const path = url.pathname;
        for (const table of [sessions, attempts])
            for (const [k, v] of table) if (v.until <= Date.now()) table.delete(k);
        const sid = hash(c[session] ?? '');
        const owner = sessions.get(sid)?.sub;
        const page = (details = {}) =>
            html(res, developers({ owner, apps: owner ? store.list(owner) : [], csrf, ...details }));
        if (get && path === '/') return page();
        if (get && path === '/login') {
            const state = random(),
                binding = random(),
                nonce = random(),
                verifier = random();
            const location = await (await rp()).start('standard', state, nonce, verifier);
            attempts.set(state, { state, binding, nonce, verifier, until: Date.now() + 300000 });
            res.appendHeader('set-cookie', cookie(flow(state), binding));
            return go(res, location);
        }
        if (get && path === '/callback') {
            const state = url.searchParams.get('state');
            const tx = attempts.get(state);
            if (!tx || c[flow(state)] !== tx.binding || !attempts.delete(state)) return bad(res);
            res.appendHeader('set-cookie', cookie(flow(state), '', 0));
            if (url.searchParams.has('error')) return go(res, '/');
            const { sub } = await (await rp()).exchange(url, tx);
            const value = random();
            sessions.delete(sid);
            sessions.set(hash(value), { sub, until: Date.now() + 900000 });
            res.appendHeader('set-cookie', cookie(session, value, 900));
            return go(res, '/');
        }
        if (get) return bad(res, 'not_found', 404);
        const data = await post();
        if (!owner) return html(res, problem('Entre novamente', 'A sessão do console expirou.'), 401);
        if (path === '/logout') {
            sessions.delete(sid);
            res.appendHeader('set-cookie', cookie(session, '', 0));
            return go(res, '/');
        }
        if (path === '/apps') {
            const name = (data.name ?? '').trim();
            const draft = { name, callback: data.callback };
            if (
                name.length < 2 ||
                name.length > 60 ||
                !/^[\p{L}\p{M}\p{N} ._-]+$/u.test(name) ||
                !callbackAllowed(data.callback)
            )
                return page({
                    draft,
                    warning:
                        'Confira o nome e use um retorno HTTPS exato, sem parâmetros ou fragmento, em um host da sua aplicação.',
                });
            if (store.list(owner).length >= 20)
                return page({ draft, warning: 'O limite local é de 20 aplicações por publicador.' });
            try {
                return page({ created: await store.create(owner, name, data.callback) });
            } catch (e) {
                if (e.code === 'ERR_SQLITE_ERROR')
                    return page({ draft, warning: 'Este retorno já está cadastrado. Use outro endereço.' });
                throw e;
            }
        }
        if (['/disable', '/rotate'].includes(path) && data.id) {
            const changed = await store.change(owner, data.id, path.slice(1));
            if (!changed) return bad(res, 'not_found', 404);
            return page({ created: changed.token ? changed : null });
        }
        return bad(res);
    };
}
