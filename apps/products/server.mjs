import { createServer } from 'node:https';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { discover } from './oidc.mjs';
import { ATTEMPT_SECONDS, SESSION_SECONDS, productStore, random } from './store.mjs';
import { page } from './views.mjs';

process.umask(0o077);
const {
    PRODUCT: product,
    ORIGIN: origin,
    OTHER_ORIGIN: other,
    ISSUER: issuer,
    CLIENT_SECRET: secret,
    PORT,
    DATA_DIR,
    TLS_CERT,
    TLS_KEY,
} = process.env;
if (!['academy', 'conf'].includes(product) || !/^[a-f0-9]{32,}$/i.test(secret ?? '')) {
    throw new Error('Configure PRODUCT e CLIENT_SECRET hexadecimal.');
}
const hosts = [origin, other, issuer].map((value) => {
    const url = new URL(value);
    if (value !== url.origin || url.protocol !== 'https:' || !url.hostname.endsWith('.localhost')) {
        throw new Error('Use origens HTTPS distintas em subdomínios de localhost.');
    }
    return url.hostname;
});
if (new Set(hosts).size !== 3 || Number(new URL(origin).port) !== Number(PORT)) {
    throw new Error('Revise os hosts dos produtos e a porta local.');
}
mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
const db = productStore(join(DATA_DIR, product + '.sqlite'), product);
const assets = new Map(
    [
        ['/site.css', ['text/css', './site.css']],
        ['/theme.css', ['text/css', '../../resources/css/theme.generated.css']],
        [
            '/inter.woff2',
            ['font/woff2', './node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'],
        ],
    ].map(([route, [type, path]]) => [route, [type, readFileSync(new URL(path, import.meta.url))]]),
);

assets.set('/favicon.svg', [
    'image/svg+xml',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="' +
        (product === 'academy' ? '#6d28d9' : '#c2410c') +
        '" d="M4 5h8v4h8V5h8v4h4v10h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V9h4z"/></svg>',
]);

let connection;
function client() {
    connection ??= discover({ issuer, product, origin, secret }).catch((error) => {
        connection = undefined;
        throw error;
    });
    return connection;
}

const sessionName = '__Host-' + product;
const pendingName = (state) => sessionName + '-' + state;
function cookie(name, value = '', duration = 0) {
    return name + '=' + value + '; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=' + duration;
}
const notices = new Map([
    ['access_denied', 'Autorização recusada. Para entrar, permita o acesso no He4rt ID.'],
    ['login_required', 'Sua sessão do He4rt ID terminou. Entre novamente para continuar.'],
    ['consent_required', 'O He4rt ID precisa da sua autorização. Entre novamente para confirmar.'],
    ['interaction_required', 'O He4rt ID precisa de uma confirmação. Entre novamente.'],
    ['invalid', 'O pedido de entrada expirou ou pertence a outro navegador. Comece a entrada novamente.'],
    ['unavailable', 'Não foi possível validar sua identidade. Confira se o He4rt ID está disponível e tente de novo.'],
    ['mismatch', 'Você usou outra conta no He4rt ID. Saia deste produto antes de trocar de conta.'],
    ['restricted', 'Este conteúdo é exclusivo de instrutores da Academy.'],
]);

async function handle(req, res) {
    res.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'no-store');
    if (req.headers.host !== new URL(origin).host || !req.url.startsWith('/')) return res.writeHead(400).end();
    const url = new URL(req.url, origin);
    if (url.origin !== origin) return res.writeHead(400).end();
    const { pathname, searchParams: params } = url;
    const get = req.method === 'GET';
    if (get && pathname === '/health') return res.writeHead(200).end('ok');
    if (get && assets.has(pathname)) {
        const [type, body] = assets.get(pathname);
        return res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=60' }).end(body);
    }
    const cookies = new Map((req.headers.cookie || '').split(/; */).map((field) => field.split('=')));
    const key = cookies.get(sessionName);
    let user;
    const redirect = (location = '/') => res.writeHead(303, { location }).end();
    const render = (notice, status = 200) =>
        res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' }).end(
            page({
                product,
                issuer,
                other,
                user,
                message: notices.get(notice),
                studio: pathname === '/studio' && status === 200,
            }),
        );
    // Local logout stays available during an outage. Other authenticated reads and writes fail closed.
    const reference = db.reference(key);
    if (reference && !(req.method === 'POST' && pathname === '/logout')) {
        try {
            if (!(await (await client()).active(reference))) {
                db.logout(key);
                res.setHeader('Set-Cookie', cookie(sessionName));
                if (get && pathname === '/') return render('login_required');
            }
        } catch {
            return render('unavailable', 503);
        }
    }
    user = db.user(key);
    if (get && pathname === '/') return render(params.get('notice'));
    if (get && pathname === '/studio') {
        if (product !== 'academy') return res.writeHead(404).end();
        return user?.role === 'instructor' ? render() : render('restricted', 403);
    }
    if (get && pathname === '/login') {
        const mode = params.has('max_age') ? 'fresh' : (params.get('prompt') ?? 'standard');
        if (
            !['standard', 'login', 'none', 'consent', 'fresh'].includes(mode) ||
            (params.has('max_age') && params.get('max_age') !== '0') ||
            params.size > 1
        )
            return res.writeHead(400).end();
        const tx = { state: random(), binding: random(), nonce: random(), verifier: random(), mode };
        const target = await (await client()).start(mode, tx.state, tx.nonce, tx.verifier);
        db.begin(tx);
        res.setHeader('Set-Cookie', cookie(pendingName(tx.state), tx.binding, ATTEMPT_SECONDS));
        return redirect(target);
    }
    if (get && pathname === '/callback') {
        const state = params.get('state');
        if (!/^[A-Za-z0-9_-]{43}$/.test(state || '') || params.getAll('state').length !== 1)
            return render('invalid', 400);
        const name = pendingName(state);
        const tx = db.consume(state, cookies.get(name));
        if (!tx) return render('invalid', 400);
        res.setHeader('Set-Cookie', cookie(name));
        if (params.has('error')) {
            const reason = params.get('error');
            return redirect('/?notice=' + (notices.has(reason) ? reason : 'invalid'));
        }
        const identity = await (await client()).exchange(url, tx);
        if (user && !db.owns(user.id, identity)) return redirect('/?notice=mismatch');
        const next = db.login(identity, key);
        res.setHeader('Set-Cookie', [cookie(name), cookie(sessionName, next, SESSION_SECONDS)]);
        return redirect();
    }
    if (req.method === 'POST') {
        if (req.headers.origin !== origin || !user) return res.writeHead(403).end();
        if (pathname === '/logout') {
            db.logout(key);
            const expired = [cookie(sessionName)];
            for (const [name, value] of cookies) {
                if (name.startsWith(sessionName + '-')) {
                    const state = name.slice(sessionName.length + 1);
                    if (!/^[A-Za-z0-9_-]{43}$/.test(state)) continue;
                    db.consume(state, value);
                    expired.push(cookie(name));
                }
            }
            res.setHeader('Set-Cookie', expired);
            return redirect();
        }
        if (pathname === '/role') {
            if (product !== 'academy') return res.writeHead(403).end();
            db.changeRole(user.id);
            return redirect();
        }
        const selected = pathname.match(/^\/selection\/([1-3])$/);
        if (selected) {
            db.toggle(user.id, Number(selected[1]));
            return redirect();
        }
    }
    res.writeHead(404).end();
}

const server = createServer({ cert: readFileSync(TLS_CERT), key: readFileSync(TLS_KEY) }, (req, res) => {
    handle(req, res).catch((error) => {
        // O cliente pode transportar código, cookies e tokens nos detalhes do erro.
        console.error(product, 'Falha na requisição', error.name, error.code ?? '');
        if (!res.headersSent) res.writeHead(303, { location: '/?notice=unavailable' });
        res.end();
    });
});
server.listen(Number(PORT), '127.0.0.1', () => console.log(product, origin));
