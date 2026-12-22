import { discover } from '../products/oidc.mjs';
import { issuer, origins, secret } from './settings.mjs';
import { bad, cookie, go, html, random } from './http.mjs';
import { developers } from './views.mjs';

const origin = origins.developers;
const flow = (state) => '__Host-console-' + state;
export function consoleApp() {
    const attempts = new Map();
    let client;
    async function rp() {
        return (client ??= await discover({ origin, issuer, product: 'developers', secret: secret('developers') }));
    }
    return async ({ url, get, res, c }) => {
        if (!get) return bad(res, 'not_found', 404);
        const path = url.pathname;
        for (const [k, v] of attempts) if (v.until <= Date.now()) attempts.delete(k);
        if (path === '/') return html(res, developers());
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
            await (await rp()).exchange(url, tx);
            return go(res, issuer + '/app/developers');
        }
        return bad(res, 'not_found', 404);
    };
}
