// Exemplo independente do README do He4rt ID. Sessões e tentativas vivem só neste processo.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { discover } from './oidc.mjs';

const { CLIENT_ID, CLIENT_SECRET, CLUBE_PORT = '19990' } = process.env;
if (!CLIENT_ID || !CLIENT_SECRET) throw Error('Informe CLIENT_ID e CLIENT_SECRET do Developers.');
const issuer = 'https://id.he4rt.localhost:19443';
const origin = new URL('https://clube.localhost:' + CLUBE_PORT);
const oidc = await discover({ issuer, origin: origin.origin, product: CLIENT_ID, secret: CLIENT_SECRET });
const random = () => randomBytes(32).toString('base64url');
const attempts = new Map();
const sessions = new Map();
const sessionName = '__Host-clube';
const flowName = (state) => '__Host-clube-' + state;
const cookie = (name, value, seconds) =>
    name + '=' + value + '; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + seconds;

async function handle(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; form-action 'self'");
    const url = new URL(req.url, origin);
    if (req.headers.host !== origin.host || url.origin !== origin.origin) return res.writeHead(400).end();
    const redirect = (location) => res.writeHead(303, { location }).end();
    const cookies = new Map((req.headers.cookie || '').split(/; */).map((field) => field.split('=')));
    for (const table of [attempts, sessions]) {
        for (const [key, item] of table) if (item.until <= Date.now()) table.delete(key);
    }
    const sid = cookies.get(sessionName);
    const user = sessions.get(sid)?.identity;

    if (req.method === 'POST' && url.pathname === '/logout') {
        if (req.headers.origin !== origin.origin || !user) return res.writeHead(403).end();
        sessions.delete(sid);
        res.setHeader('Set-Cookie', cookie(sessionName, '', 0));
        return redirect('/');
    }
    if (req.method !== 'GET') return res.writeHead(405).end();
    if (url.pathname === '/') {
        const content = user
            ? '<a href="/me">Ver identidade</a><form method="post" action="/logout"><button>Sair do Clube</button></form>'
            : '<a href="/login">Entrar com He4rt ID</a>';
        return res
            .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
            .end(
                '<!doctype html><html lang="pt-BR"><title>Clube</title><main><h1>Clube</h1>' +
                    content +
                    '</main></html>',
            );
    }
    if (url.pathname === '/me') {
        return res
            .writeHead(user ? 200 : 401, { 'Content-Type': 'application/json' })
            .end(JSON.stringify(user ? { ...user, role: 'membro' } : { error: 'login_required' }));
    }
    if (url.pathname === '/login') {
        if (user) return redirect('/');
        const state = random();
        const tx = { state, nonce: random(), verifier: random(), binding: random(), until: Date.now() + 300_000 };
        const location = await oidc.start('standard', state, tx.nonce, tx.verifier);
        attempts.set(state, tx);
        res.setHeader('Set-Cookie', cookie(flowName(state), tx.binding, 300));
        return redirect(location);
    }
    if (url.pathname !== '/callback') return res.writeHead(404).end();

    const states = url.searchParams.getAll('state');
    const tx = states.length === 1 && attempts.get(states[0]);
    if (!tx || cookies.get(flowName(tx.state)) !== tx.binding) return res.writeHead(400).end('Tentativa inválida.');
    attempts.delete(tx.state);
    res.appendHeader('Set-Cookie', cookie(flowName(tx.state), '', 0));
    if (url.searchParams.has('error') || user) return redirect('/');
    // A sessão local só começa depois de validar o ID token e consultar UserInfo.
    const identity = await oidc.exchange(url, tx);
    const key = random();
    sessions.set(key, { identity, until: Date.now() + 900_000 });
    res.appendHeader('Set-Cookie', cookie(sessionName, key, 900));
    return redirect('/');
}

const tls = { key: readFileSync('clube.key'), cert: readFileSync('clube.pem') };
createServer(tls, (req, res) => {
    handle(req, res).catch(() =>
        res.writeHead(400).end('Falha ao validar o login. Confira o cliente e a URL de retorno.'),
    );
}).listen(Number(origin.port), '127.0.0.1', () => console.log('Clube disponível em', origin.origin));
