import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const home = mkdtempSync(join(tmpdir(), 'he4rt-gateway-'));
process.env.HE4RT_HOME = home;
const { isAuth } = await import('../accounts.mjs');
const { serve } = await import('../http.mjs');
const { provider } = await import('../provider.mjs');

await test('A ponte expõe apenas operações nativas de caminhos explícitos', () => {
    const session = 'a'.repeat(64);
    for (const [path, method] of [
        ['/app', 'GET'],
        ['/app/account/grants/academy', 'DELETE'],
        ['/app/account/grants/app' + '0'.repeat(24), 'DELETE'],
        ['/app/account/profile', 'GET'],
        ['/app/account/security', 'PUT'],
        ['/app/account/sessions/' + session, 'DELETE'],
        ['/app/developers/3/secrets', 'POST'],
        ['/admin/identity', 'GET'],
        ['/admin/identity/accounts/1/reactivations', 'POST'],
        ['/admin/identity/clients/7/reviews', 'POST'],
        ['/app/two-factor/options', 'POST'],
        ['/reset-password/' + randomBytes(32).toString('base64url'), 'GET'],
    ])
        assert.ok(isAuth(path, method));
    for (const path of [
        '/internal',
        '/app/identity-proof',
        '/admin',
        '/admin/setup/mail',
        '/app/teams',
        '/app/account/grants/unknown',
        '/app/account/grants/academy/other',
        '/build/../internal',
        '/admin/identity/clients/name/reviews',
        '/app/developers/a',
        '/app/account/sessions/123',
    ]) {
        for (const method of ['GET', 'POST', 'PUT', 'DELETE']) assert.equal(isAuth(path, method), false);
    }
    assert.equal(isAuth('/app/account/security', 'POST'), false);
    assert.equal(isAuth('/admin/identity/keys', 'GET'), false);
    assert.equal(isAuth('/app/developers', 'DELETE'), false);
});

await test('Clientes aprovados trocam códigos e somente backends internos conferem sessões', async (t) => {
    t.after(() => rmSync(home, { recursive: true, force: true }));
    execFileSync(
        'openssl',
        [
            'req',
            '-x509',
            '-newkey',
            'rsa:2048',
            '-noenc',
            '-days',
            '1',
            '-subj',
            '/CN=127.0.0.1',
            '-addext',
            'subjectAltName=IP:127.0.0.1',
            '-keyout',
            'tls.key',
            '-out',
            'tls.pem',
        ],
        { cwd: home, stdio: 'ignore' },
    );
    const password = randomBytes(32).toString('hex');
    writeFileSync(join(home, 'academy.secret'), password);
    const basic = (id, value = password) => 'Basic ' + Buffer.from(id + ':' + value).toString('base64');
    const approved = basic('academy');
    const status = { academy: 'active', external: 'active', pending: 'pending', retired: 'disabled' };
    const store = { lookup: async (id) => (status[id] ? { id, status: status[id] } : null) };
    const sub = randomUUID(),
        session = randomUUID();
    const calls = [];
    const op = async (cmd, args) => {
        calls.push(cmd);
        if (cmd === 'token') return { access_token: 'test' };
        if (args.client_id !== 'academy' || args.sub !== sub) return { error: 'invalid_request' };
        return { active: args.session === session };
    };
    const origin = 'https://127.0.0.1:0';
    const server = await serve(origin, provider({ op, store }));
    t.after(() => server.close());
    const ca = readFileSync(join(home, 'tls.pem'));
    function post(path, authorization, data = { sub, session }, extra = {}) {
        return new Promise((resolve, reject) => {
            const req = request(
                {
                    hostname: '127.0.0.1',
                    port: server.address().port,
                    path,
                    method: 'POST',
                    ca,
                    headers: {
                        host: new URL(origin).host,
                        authorization,
                        'content-type': 'application/x-www-form-urlencoded',
                        ...extra,
                    },
                },
                (res) => {
                    let body = '';
                    res.on('data', (chunk) => (body += chunk));
                    res.on('end', () =>
                        resolve({ status: res.statusCode, cookie: res.headers['set-cookie'], body: JSON.parse(body) }),
                    );
                },
            );
            req.on('error', reject);
            req.end(new URLSearchParams(data).toString());
        });
    }
    const check = '/session/check';
    for (const authorization of [
        basic('external'),
        basic('pending'),
        basic('academy', '0'.repeat(64)),
        'Basic not-valid',
    ]) {
        assert.equal((await post(check, authorization)).status, 401);
    }
    for (const id of ['pending', 'retired', 'unknown']) assert.equal((await post('/token', basic(id))).status, 401);
    assert.equal((await post(check, approved, { sub, session }, { cookie: 'browser=1' })).status, 401);
    assert.equal((await post(check, approved, { sub, session }, { origin })).status, 401);
    assert.equal((await post(check, approved, { sub, session: 'wrong' })).status, 400);
    assert.equal((await post('/admin/identity/keys', approved)).status, 403);
    assert.deepEqual(calls, []);
    assert.deepEqual(await post(check, approved), { status: 200, cookie: undefined, body: { active: true } });
    assert.deepEqual((await post(check, approved, { sub, session: randomUUID() })).body, { active: false });
    assert.equal((await post(check, approved, { sub: randomUUID(), session })).status, 503);
    assert.equal((await post('/token', basic('external'))).status, 200);
    assert.deepEqual(calls, ['session_check', 'session_check', 'session_check', 'token']);
});
