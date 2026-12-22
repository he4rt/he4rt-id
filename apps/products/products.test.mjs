import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:https';
import { createServer as tcpServer } from 'node:net';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { Agent } from 'undici';
import { productStore, SESSION_SECONDS, ATTEMPT_SECONDS, random } from './store.mjs';

await test('Tentativas independentes, consumo atômico por navegador e expiração', (t) => {
    let now = 10;
    const db = productStore(':memory:', 'academy', () => now);
    t.after(db.close);
    const tx = { state: 'a', binding: random(), nonce: random(), verifier: random(), mode: 'standard' };
    db.begin(tx);
    db.begin({ ...tx, state: 'b' });
    assert.equal(db.consume('a', random()), undefined);
    assert.equal(db.consume('b', tx.binding).nonce, tx.nonce);
    assert.equal(db.consume('b', tx.binding), undefined);
    assert.equal(db.consume('a', tx.binding).nonce, tx.nonce);
    db.begin(tx);
    now += ATTEMPT_SECONDS;
    assert.equal(db.consume('a', tx.binding), undefined);
});

await test('Papéis e atividades persistem por par (iss, sub), sem sessão eterna', (t) => {
    let now = 20;
    const db = productStore(':memory:', 'academy', () => now);
    t.after(db.close);
    const principal = { iss: 'https://id.localhost', sub: random(), session: randomUUID() };
    const key = db.login(principal);
    assert.deepEqual({ ...db.reference(key) }, { sub: principal.sub, session: principal.session });
    const { id } = db.user(key);
    db.changeRole(id);
    db.toggle(id, 1);
    now += SESSION_SECONDS;
    assert.equal(db.user(key), undefined);
    assert.equal(db.reference(key), undefined);
    const next = db.login(principal);
    assert.deepEqual(db.user(next), { id, role: 'instructor', selections: [1] });
    const other = db.login({ ...principal, iss: 'https://other.localhost' }, next);
    assert.equal(db.user(next), undefined);
    assert.equal(db.user(other).role, 'student');
    assert.deepEqual(db.user(other).selections, []);
});

await test('Atualização preserva progresso, mas invalida sessões sem referência central', (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'he4rt-upgrade-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const path = join(dir, 'academy.sqlite');
    const principal = { iss: 'https://id.localhost', sub: random(), session: randomUUID() };
    const old = productStore(path, 'academy');
    const key = old.login(principal);
    old.toggle(old.user(key).id, 1);
    old.close();
    const legacy = new DatabaseSync(path);
    legacy.exec('ALTER TABLE sessions DROP COLUMN central_session');
    legacy.close();
    const updated = productStore(path, 'academy');
    t.after(updated.close);
    assert.equal(updated.user(key), undefined);
    assert.deepEqual(updated.user(updated.login(principal)).selections, [1]);
});

async function port() {
    const server = tcpServer().listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address();
    await new Promise((done) => server.close(done));
    return port;
}

async function signingKey() {
    const pair = await generateKeyPair('RS256');
    return {
        key: pair.privateKey,
        jwk: { ...(await exportJWK(pair.publicKey)), kid: random(), alg: 'RS256', use: 'sig' },
    };
}

await test('Dois backends HTTPS, cache JWKS, isolamento e erros OIDC', async (t) => {
    const dir = mkdtempSync(join(tmpdir(), 'he4rt-rps-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const crt = join(dir, 'cert.pem');
    const pem = join(dir, 'test.key');
    execFileSync(
        'openssl',
        [
            'req',
            '-x509',
            '-newkey',
            'rsa:2048',
            '-nodes',
            '-days',
            '1',
            '-subj',
            '/CN=id.localhost',
            '-addext',
            'subjectAltName=DNS:id.localhost,DNS:academy.localhost,DNS:conf.localhost',
            '-keyout',
            pem,
            '-out',
            crt,
        ],
        { stdio: 'ignore' },
    );
    const cert = readFileSync(crt);
    const dispatcher = new Agent({
        connect: {
            ca: cert,
            lookup(host, options, done) {
                if (options.all) done(null, [{ address: '127.0.0.1', family: 4 }]);
                else done(null, '127.0.0.1', 4);
            },
        },
    });
    t.after(() => dispatcher.close());
    const codes = new Map();
    const accesses = new Map();
    const clients = new Map();
    const sessions = new Map();
    let unavailable = false;
    let jwksRequests = 0;
    let active = await signingKey();
    const op = createServer({ cert, key: readFileSync(pem) }, async (req, res) => {
        const reply = (body) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(body));
        if (req.url === '/.well-known/openid-configuration') {
            return reply({
                issuer,
                token_endpoint: issuer + '/token',
                authorization_endpoint: issuer + '/authorize',
                jwks_uri: issuer + '/jwks',
                userinfo_endpoint: issuer + '/userinfo',
                code_challenge_methods_supported: ['S256'],
            });
        }
        if (req.url === '/jwks') {
            jwksRequests++;
            return reply({ keys: [active.jwk] });
        }
        if (req.url === '/userinfo') return reply(accesses.get(req.headers.authorization));
        let body = '';
        for await (const chunk of req) body += chunk;
        const form = new URLSearchParams(body);
        if (req.url === '/session/check') {
            assert.equal(req.method, 'POST');
            assert.equal(req.headers.cookie, undefined);
            if (unavailable) return res.writeHead(503).end();
            const session = sessions.get(form.get('session'));
            return reply({
                active: !!session && session.basic === req.headers.authorization && session.sub === form.get('sub'),
            });
        }
        if (req.url !== '/token') return res.writeHead(404).end();
        const request = codes.get(form.get('code'));
        if (!request) return res.writeHead(400).end();
        codes.delete(form.get('code'));
        const { params, scenario } = request;
        const aud = params.get('client_id');
        const basic = 'Basic ' + Buffer.from(aud + ':' + clients.get(aud)).toString('base64');
        const challenge = createHash('sha256').update(form.get('code_verifier')).digest('base64url');
        if (
            params.get('code_challenge') !== challenge ||
            req.headers.authorization !== basic ||
            form.get('redirect_uri') !== params.get('redirect_uri')
        )
            return res.writeHead(401).end();
        const payload = {
            sub: 'member',
            iss: issuer,
            aud,
            auth_time: Math.floor(Date.now() / 1000),
            nonce: params.get('nonce'),
        };
        const id_token = await new SignJWT({ ...payload, ...scenario.claims })
            .setProtectedHeader({ alg: 'RS256', kid: active.jwk.kid })
            .setIssuedAt()
            .setExpirationTime('60s')
            .sign(scenario.otherKey ?? active.key);
        const access_token = random();
        accesses.set('Bearer ' + access_token, scenario.info ?? { sub: payload.sub });
        const he4rt_session = scenario.omitSession ? undefined : randomUUID();
        sessions.set(he4rt_session, { basic, sub: scenario.claims?.sub ?? payload.sub });
        reply({ id_token, access_token, token_type: 'Bearer', expires_in: 60, he4rt_session });
    });
    op.listen(0, '127.0.0.1');
    await once(op, 'listening');
    t.after(() => {
        op.closeAllConnections();
        op.close();
    });
    const issuer = 'https://id.localhost:' + op.address().port;
    async function launch(product, other) {
        const p = await port();
        const origin = 'https://' + product + '.localhost:' + p;
        const secret = randomBytes(32).toString('hex');
        clients.set(product, secret);
        const child = spawn(process.execPath, ['server.mjs'], {
            cwd: import.meta.dirname,
            env: {
                PRODUCT: product,
                ORIGIN: origin,
                ISSUER: issuer,
                OTHER_ORIGIN: other,
                CLIENT_SECRET: secret,
                PORT: String(p),
                TLS_KEY: pem,
                TLS_CERT: crt,
                DATA_DIR: dir,
                NODE_EXTRA_CA_CERTS: crt,
            },
            stdio: ['ignore', 'pipe', 'inherit'],
        });
        t.after(() => {
            child.kill();
        });
        await Promise.race([
            once(child.stdout, 'data'),
            once(child, 'exit').then(() => {
                throw Error('Produto indisponível');
            }),
        ]);
        const cookies = new Map();
        async function call(path, method = 'GET', from = origin) {
            const headers = { cookie: [...cookies].map((pair) => pair.join('=')).join('; ') };
            if (method === 'POST') headers.origin = from;
            const res = await fetch(origin + path, { method, headers, redirect: 'manual', dispatcher });
            for (const field of res.headers.getSetCookie()) {
                const [key, value] = field.split(';')[0].split('=');
                if (value) cookies.set(key, value);
                else cookies.delete(key);
            }
            return { status: res.status, location: res.headers.get('location'), body: await res.text() };
        }
        async function begin(query = '') {
            const result = await call('/login' + query);
            assert.equal(result.status, 303);
            assert.ok(result.location.startsWith(issuer + '/authorize?'));
            const params = new URL(result.location).searchParams;
            assert.equal(params.get('scope'), 'openid');
            assert.equal(params.get('code_challenge_method'), 'S256');
            return async (scenario = {}) => {
                const code = random();
                codes.set(code, { params, scenario });
                return call(
                    '/callback?state=' +
                        params.get('state') +
                        (scenario.error ? '&error=' + scenario.error : '&code=' + code),
                );
            };
        }
        return { begin, call };
    }
    const a = await launch('academy', 'https://conf.localhost');
    const b = await launch('conf', 'https://academy.localhost');
    const first = await a.begin(),
        second = await a.begin();
    assert.equal((await second()).location, '/');
    assert.equal((await first()).location, '/');
    assert.equal((await first()).status, 400);
    assert.equal(jwksRequests, 1);
    assert.equal((await b.begin().then((f) => f())).location, '/');
    assert.equal((await a.call('/studio')).status, 403);
    assert.equal((await b.call('/role', 'POST')).status, 403);
    assert.equal((await a.call('/role', 'POST', issuer)).status, 403);
    assert.equal((await a.call('/role', 'POST')).status, 303);
    assert.equal((await a.call('/studio')).status, 200);
    assert.match((await b.call('/')).body, /Participante/);
    const changed = await (await a.begin('?prompt=login'))({ claims: { sub: 'another' }, info: { sub: 'another' } });
    assert.equal(changed.location, '/?notice=mismatch');
    assert.equal((await a.call('/studio')).status, 200);
    assert.equal((await a.call('/logout', 'POST')).status, 303);
    assert.equal((await a.call('/studio')).status, 403);
    assert.match((await b.call('/')).body, /Participante/);
    const badKey = (await signingKey()).key;
    for (const scenario of [
        { claims: { nonce: 'wrong' } },
        { claims: { aud: 'conf' } },
        { otherKey: badKey },
        { info: { sub: 'another' } },
        { info: { sub: 'member', role: 'admin' } },
        { omitSession: true },
    ]) {
        const rejected = await (await a.begin())(scenario);
        assert.equal(rejected.location, '/?notice=unavailable');
        assert.doesNotMatch((await a.call('/')).body, /data-testid="dashboard"/);
    }
    const denied = await (await a.begin('?prompt=consent'))({ error: 'access_denied' });
    assert.match((await a.call(denied.location)).body, /Autorização recusada/);
    assert.equal((await (await a.begin('?max_age=0'))({ claims: { auth_time: 1 } })).location, '/?notice=unavailable');
    active = await signingKey();
    assert.equal((await (await a.begin('?prompt=login'))()).location, '/');
    assert.equal(jwksRequests, 3);
    assert.equal((await a.call('/studio')).status, 200);
    unavailable = true;
    const outage = await a.call('/studio');
    assert.equal(outage.status, 503);
    assert.doesNotMatch(outage.body, /data-testid="dashboard"/);
    assert.equal((await a.call('/role', 'POST')).status, 503);
    assert.equal((await b.call('/selection/1', 'POST')).status, 503);
    unavailable = false;
    assert.equal((await a.call('/studio')).status, 200);
    assert.match((await b.call('/')).body, /value="0"/);
    sessions.clear();
    assert.equal((await a.call('/role', 'POST')).status, 403);
    assert.equal((await a.call('/studio')).status, 403);
    assert.doesNotMatch((await b.call('/')).body, /data-testid="dashboard"/);
    assert.equal((await b.call('/selection/1', 'POST')).status, 403);
    assert.equal((await (await a.begin())()).location, '/');
    assert.equal((await a.call('/studio')).status, 200);
    unavailable = true;
    assert.equal((await a.call('/logout', 'POST')).status, 303);
    assert.equal((await a.call('/studio')).status, 403);
});
