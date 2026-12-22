// Standalone integration test. Only ephemeral signing keys, PostgreSQL and loopback HTTPS.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createPublicKey, createHash, randomBytes, generateKeyPairSync, verify } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';

const random = () => randomBytes(32).toString('base64url');
const dir = mkdtempSync(resolve(tmpdir(), 'he4rt-oidc-'));
const processes = [];
const keys = [];
const password = random();
let container,
    server,
    issuer,
    database,
    fetches = 0;
const run = (command, ...args) =>
    execFileSync(command, args, {
        cwd: dir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 120_000,
        env: { ...process.env, POSTGRES_PASSWORD: password },
    }).trim();
const docker = (...args) => run('docker', ...args);
const sql = (query) => docker('exec', container, 'psql', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-c', query);

async function setup() {
    assert.ok(docker('context', 'inspect', '--format', '{{.Endpoints.docker.Host}}').startsWith('unix://'));
    const image = 'postgres@sha256:223efeb196329b55b3b9a13db144956411dbc18e727e59f681c3e0aede6475cf';
    container = docker('run', '--rm', '-d', '-p', '127.0.0.1::5432', '-e', 'POSTGRES_PASSWORD', image);
    for (let n = 0; n < 100; n++) {
        try {
            docker('exec', container, 'pg_isready', '-q', '-h', '127.0.0.1', '-U', 'postgres');
            break;
        } catch {
            await sleep(150);
        }
    }
    const address = docker('port', container, '5432/tcp');
    assert.match(address, /^127\.0\.0\.1:\d+$/);
    database = 'postgres://postgres:' + password + '@' + address + '/postgres?sslmode=disable';
    // Minimal contract supplied by Sycorax in the full pilot.
    sql(`CREATE TABLE public.users(id bigint PRIMARY KEY, identity_version bigint NOT NULL DEFAULT 0, suspended_at bigint);
          INSERT INTO public.users (id) VALUES (1), (2);`);
    run(
        'openssl',
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-noenc',
        '-days',
        '1',
        '-subj',
        '/CN=id.he4rt.localhost',
        '-addext',
        'subjectAltName=DNS:id.he4rt.localhost',
        '-addext',
        'basicConstraints=critical,CA:FALSE',
        '-keyout',
        'tls.key',
        '-out',
        'tls.pem',
    );
    server = createServer(
        {
            key: readFileSync(dir + '/tls.key'),
            cert: readFileSync(dir + '/tls.pem'),
        },
        (req, res) => {
            if (req.url !== '/jwks.json') return res.writeHead(404).end();
            fetches++;
            res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ keys }));
        },
    );
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    issuer = 'https://id.he4rt.localhost:' + server.address().port;
}
function start(binary, extra = {}) {
    const env = {
        ISSUER: issuer,
        DATABASE_URL: database,
        TLS_CA: dir + '/tls.pem',
        ...extra,
    };
    const child = spawn(resolve(process.env.CARGO_TARGET_DIR || 'target', 'debug', binary), {
        env,
        stdio: ['pipe', 'pipe', 'inherit'],
    });
    const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
    processes.push(child);
    return async (cmd, args = {}) => {
        child.stdin.write(JSON.stringify({ cmd, ...args }) + '\n');
        const line = await lines.next();
        assert.ok(!line.done, 'worker exited');
        return JSON.parse(line.value);
    };
}
function key(kid) {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
        modulusLength: 2048,
    });
    keys.push({
        ...publicKey.export({ format: 'jwk' }),
        kid,
        alg: 'RS256',
        use: 'sig',
    });
    return { kid, pem: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}
const app = (client_id) => ({
    client_id,
    callback: 'https://' + client_id + '.localhost/callback',
    secret: random() + '-_',
});
const academy = app('academy'),
    conf = app('conf');
const auth_time = Math.floor(Date.now() / 1000) - 70;
function basic(client) {
    const escaped = client.secret.replaceAll('-', '%2D').replaceAll('_', '%5F');
    return 'Basic ' + Buffer.from(client.client_id + ':' + escaped).toString('base64');
}
function request(client) {
    const verifier = random();
    const data = {
        client_id: client.client_id,
        redirect_uri: client.callback,
        response_type: 'code',
        scope: 'openid',
        state: random(),
        nonce: random(),
        code_challenge_method: 'S256',
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    };
    return { data, verifier };
}
async function authorize(worker, client, user_id = 1, identity_version = 0, device) {
    const { data, verifier } = request(client);
    const result = await worker('authorize', { user_id, auth_time, identity_version, device, data });
    assert.ok(result.location, result.error);
    const url = new URL(result.location);
    assert.equal(url.origin + url.pathname, client.callback);
    assert.ok(url.searchParams.get('state') === data.state);
    return {
        nonce: data.nonce,
        args: {
            auth: basic(client),
            data: {
                redirect_uri: client.callback,
                code_verifier: verifier,
                code: url.searchParams.get('code'),
                grant_type: 'authorization_code',
            },
        },
    };
}
function check(tokens, client, nonce, kid) {
    assert.ok(tokens.id_token && tokens.access_token, tokens.error);
    const [header, payload, sig] = tokens.id_token.split('.');
    const metadata = JSON.parse(Buffer.from(header, 'base64url'));
    assert.ok(metadata.alg === 'RS256' && metadata.kid === kid);
    const publicKey = createPublicKey({
        key: keys.find((k) => k.kid === kid),
        format: 'jwk',
    });
    assert.ok(verify('RSA-SHA256', Buffer.from(header + '.' + payload), publicKey, Buffer.from(sig, 'base64url')));
    const claims = JSON.parse(Buffer.from(payload, 'base64url'));
    assert.ok(claims.nonce === nonce && claims.sub && claims.iss === issuer);
    assert.deepEqual([claims.aud].flat(), [client.client_id]);
    assert.equal(claims.auth_time, auth_time);
    assert.ok(!claims.email && !claims.roles && !tokens.refresh_token);
    return claims.sub;
}
async function exercise() {
    const a = start('issuer'),
        b = start('issuer');
    const old = key('old');
    for (const worker of [a, b]) {
        assert.deepEqual(await worker('init'), { ok: true });
        assert.equal((await worker('activate', old)).kid, old.kid);
    }
    for (const client of [academy, conf]) assert.deepEqual(await a('register', client), { ok: true });
    const replicas = [start('userinfo'), start('userinfo')];
    const test = async (token, sub) => {
        for (const r of replicas)
            assert.deepEqual(await r('verify', { token }), sub ? { sub } : { error: 'invalid_token' });
    };
    const rejected = request(academy).data;
    rejected.scope = 'openid email';
    assert.equal(
        (await a('authorize', { user_id: 1, auth_time, identity_version: 0, data: rejected })).error,
        'invalid_request',
    );
    assert.deepEqual(await a('grants', { user_id: 1 }), { clients: [] });
    const lookup = () => a('subject', { user_id: 1, create: false });
    assert.deepEqual(await lookup(), { sub: null });
    const owner = await b('subject', { user_id: 1 });
    assert.deepEqual(await lookup(), owner);
    assert.equal((await a('subject', { user_id: 3 })).error, 'invalid_request');
    const one = await authorize(a, academy);
    const responses = await Promise.all([a('token', one.args), b('token', one.args)]);
    assert.deepEqual(
        responses.map((r) => r.error || 'ok').sort((a, b) => a.localeCompare(b)),
        ['invalid_grant', 'ok'],
    );
    const first = responses.find((r) => !r.error);
    const sub = check(first, academy, one.nonce, 'old');
    assert.deepEqual(owner, { sub });
    await test(first.access_token, sub);
    await test(first.access_token, sub);
    await test(first.id_token);
    assert.equal(fetches, 2);
    console.log('OK authenticated code exchange, one winner, auth_time and nonce, two HTTPS caches');
    const fresh = key('new');
    for (const r of replicas)
        assert.deepEqual(await r('refresh'), {
            ok: true,
            kids: ['old', 'new'],
        });
    assert.equal((await b('activate', fresh)).kid, 'new');
    const two = await authorize(b, conf);
    const second = await b('token', two.args);
    assert.ok(sub === check(second, conf, two.nonce, 'new'));
    await test(first.access_token, sub);
    await test(second.access_token, sub);
    assert.equal(fetches, 4);
    await a('register', academy);
    assert.deepEqual(await a('grants', { user_id: 1 }), {
        clients: ['academy', 'conf'],
    });
    console.log('OK same subject, separate client audiences, persistent grants and key overlap');
    const pending = await authorize(a, academy);
    assert.deepEqual(await b('revoke', { user_id: 1, client_id: 'academy' }), {
        ok: true,
    });
    await test(first.access_token);
    await test(second.access_token, sub);
    const renewed = await authorize(a, academy);
    assert.equal((await a('token', pending.args)).error, 'invalid_grant');
    const third = await b('token', renewed.args);
    assert.ok(check(third, academy, renewed.nonce, 'new') === sub);
    await test(third.access_token, sub);
    await test(first.access_token);
    const different = await authorize(a, academy, 2);
    const fourth = await b('token', different.args);
    assert.ok(check(fourth, academy, different.nonce, 'new') !== sub);
    assert.deepEqual(await a('grants', { user_id: 2 }), {
        clients: ['academy'],
    });
    assert.deepEqual(await a('disable', { client_id: 'conf' }), { ok: true });
    await test(second.access_token);
    await test(third.access_token, sub);
    assert.deepEqual(await a('register', { ...academy, secret: random() }), {
        ok: true,
    });
    await test(third.access_token);
    await test(fourth.access_token);
    console.log(
        'OK revocation, no code/token resurrection after re-consent, account isolation, client disable and credential rotation',
    );
    await a('register', academy);
    const external = app('thirdparty');
    await a('register', external);
    const externalToken = await b('token', (await authorize(a, external)).args);
    assert.ok(!('he4rt_session' in externalToken));
    await test(externalToken.access_token, sub);
    const current = await a('token', (await authorize(b, academy)).args);
    const active = async (session, overrides = {}) =>
        (await b('session_check', { client_id: 'academy', sub, session, ...overrides })).active;
    assert.equal(await active(current.he4rt_session), true);
    assert.equal(await active(current.he4rt_session, { client_id: 'conf' }), false);
    assert.equal(await active(current.he4rt_session, { sub: 'another' }), false);
    assert.equal(await active(first.he4rt_session), false);
    const local = 'a'.repeat(64);
    const remote = 'b'.repeat(64);
    const other = await b('token', (await authorize(a, academy, 2, 0, local)).args);
    const account2 = await a('subject', { user_id: 2 });
    const before = await authorize(a, academy);
    const delayed = await authorize(b, academy);
    const canAuthorize = async (identity_version) =>
        a('authorize', {
            user_id: 1,
            auth_time,
            identity_version,
            data: request(academy).data,
        });
    const stopped = processes.at(-1);
    const closed = once(stopped, 'exit');
    stopped.stdin.end();
    await closed;
    replicas.pop();
    sql('UPDATE public.users SET suspended_at = 1, identity_version = 1 WHERE id = 1');
    assert.equal((await a('subject', { user_id: 1 })).error, 'invalid_request');
    assert.deepEqual(await lookup(), { sub: null });
    assert.equal((await canAuthorize(1)).error, 'invalid_request');
    assert.equal(await active(current.he4rt_session), false);
    assert.equal((await b('token', before.args)).error, 'invalid_grant');
    await test(current.access_token);
    await test(externalToken.access_token);
    replicas.push(start('userinfo'));
    await test(current.access_token);
    await test(other.access_token, account2.sub);
    assert.equal(await active(other.he4rt_session, account2), true);
    sql('UPDATE public.users SET suspended_at = NULL WHERE id = 1');
    assert.equal((await canAuthorize(0)).error, 'invalid_request');
    assert.equal((await canAuthorize(undefined)).error, 'invalid_request');
    assert.equal((await b('token', delayed.args)).error, 'invalid_grant');
    assert.equal(await active(current.he4rt_session), false);
    await test(current.access_token);
    const resumed = await a('token', (await authorize(b, academy, 1, 1)).args);
    assert.equal(await active(resumed.he4rt_session), true);
    await test(resumed.access_token, sub);
    sql('UPDATE public.users SET identity_version=2 WHERE id=1');
    assert.equal(await active(resumed.he4rt_session), false);
    await test(resumed.access_token);
    await test(other.access_token, account2.sub);
    console.log('OK suspension with one replica down, recovery, reactivation without replay and global logout');

    const unbound = await b('token', (await authorize(a, academy, 2)).args);
    assert.equal(await active(unbound.he4rt_session, account2), true);
    const pilot = start('issuer', { HE4RT_ID_REGISTRY: 'true' });
    assert.deepEqual(await pilot('init'), { error: 'server_error' });
    sql(`CREATE TABLE public.identity_clients(client_id varchar(255) PRIMARY KEY, status varchar(255) NOT NULL)`);
    assert.deepEqual(await pilot('init'), { error: 'server_error' });
    sql(`CREATE TABLE public.identity_device_revocations(
            account_id bigint, device varchar(64), expires_at bigint, UNIQUE(account_id,device)
        )`);
    assert.deepEqual(await pilot('init'), { ok: true });
    assert.deepEqual(await b('init'), { ok: true });
    assert.equal(await active(unbound.he4rt_session, account2), false);
    await test(unbound.access_token);
    await test(other.access_token, account2.sub);
    const beginExternal = () =>
        pilot('authorize', {
            user_id: 2,
            auth_time,
            identity_version: 0,
            data: request(external).data,
        });
    assert.equal((await beginExternal()).error, 'invalid_client');
    sql("INSERT INTO public.identity_clients VALUES ('thirdparty','pending')");
    assert.equal((await beginExternal()).error, 'invalid_client');
    sql("UPDATE public.identity_clients SET status='active' WHERE client_id='thirdparty'");
    const approved = await a('token', (await authorize(pilot, external, 2)).args);
    await test(approved.access_token, account2.sub);
    const waiting = await authorize(pilot, external, 2);
    assert.deepEqual(await pilot('grants', { user_id: 2 }), { clients: ['academy', 'thirdparty'] });
    // A committed review must take effect even if the issuer never receives the cleanup command.
    sql("UPDATE public.identity_clients SET status='disabled' WHERE client_id='thirdparty'");
    assert.equal((await beginExternal()).error, 'invalid_client');
    assert.equal((await b('token', waiting.args)).error, 'invalid_client');
    assert.deepEqual(await pilot('grants', { user_id: 2 }), { clients: ['academy'] });
    await test(approved.access_token);
    await test(other.access_token, account2.sub);
    assert.deepEqual(await pilot('disable', { client_id: 'thirdparty' }), { ok: true });
    assert.deepEqual(await pilot('disable', { client_id: 'thirdparty' }), { ok: true });
    console.log('OK registry upgrade, inactive and pending clients, disabled before cleanup, repeated cleanup');

    const beginDevice = (device) =>
        pilot('authorize', { user_id: 2, auth_time, identity_version: 0, device, data: request(academy).data });
    assert.equal((await beginDevice()).error, 'invalid_request');
    assert.equal((await beginDevice('B'.repeat(64))).error, 'invalid_request');
    assert.deepEqual(await pilot('register', conf), { ok: true });
    const pendingDevice = await authorize(pilot, academy, 2, 0, remote);
    const apps = [];
    for (const client of [academy, conf]) {
        const grant = await authorize(pilot, client, 2, 0, remote);
        const tokens = await b('token', grant.args);
        const binding = { ...account2, client_id: client.client_id };
        assert.equal(await active(tokens.he4rt_session, binding), true);
        for (const token of [tokens.id_token, tokens.access_token]) {
            assert.ok(!Buffer.from(token.split('.')[1], 'base64url').toString().includes(remote));
        }
        await test(tokens.access_token, account2.sub);
        apps.push({ tokens, binding });
    }
    sql(`INSERT INTO public.identity_device_revocations VALUES
        (2,'${remote}',extract(epoch FROM now()) + 10800),
        (1,'${local}',extract(epoch FROM now()) + 10800),
        (2,'${local}',extract(epoch FROM now()) - 1)`);
    assert.equal((await beginDevice(remote)).error, 'invalid_request');
    assert.equal((await a('token', pendingDevice.args)).error, 'invalid_grant');
    for (const { tokens, binding } of apps) {
        assert.equal(await active(tokens.he4rt_session, binding), false);
        await test(tokens.access_token);
    }
    assert.equal(await active(other.he4rt_session, account2), true);
    await test(other.access_token, account2.sub);
    assert.ok((await beginDevice(local)).location);
    console.log(
        'OK remote device revokes stale proof, code, tokens and product sessions without affecting other devices',
    );

    sql(`CREATE TABLE public.identity_attempts(flow text PRIMARY KEY,account bigint,client_id text,stage text,expires bigint);
        CREATE TABLE public.identity_withdrawals(account bigint, client_id text);
        INSERT INTO public.identity_attempts VALUES
            ('single',2,'academy','issuing',extract(epoch FROM now())+300),
            ('expired',2,'academy','issuing',0),
            ('other',1,'academy','issuing',extract(epoch FROM now())+300),
            ('pending',2,'academy','ready',extract(epoch FROM now())+300);`);
    const strict = () => start('issuer', { HE4RT_ID_REGISTRY: 'true', HE4RT_ID_ATTEMPTS: 'true' });
    const reader = strict(),
        writer = strict();
    const issue = (worker, attempt) =>
        worker('authorize', {
            user_id: 2,
            auth_time,
            identity_version: 0,
            device: local,
            data: request(academy).data,
            attempt,
        });
    for (const flow of [undefined, 'expired', 'other', 'pending']) {
        assert.equal((await issue(reader, flow)).error, 'invalid_request');
    }
    const race = await Promise.all([issue(reader, 'single'), issue(writer, 'single')]);
    assert.equal(race.filter((r) => r.location).length, 1);
    assert.equal(race.filter((r) => r.error === 'invalid_request').length, 1);
    assert.equal((await issue(strict(), 'single')).error, 'invalid_request');
    console.log('OK PostgreSQL attempt binding, expiry and single consumption across processes');

    const generation = async () => (await pilot('directory', { user_id: 2 })).versions.academy;
    const previous = await generation();
    assert.match(previous, /^[0-9a-f-]{36}$/);
    const withdrawal = `SELECT authkestra.he4rt_withdraw(2,'academy','${previous}'::uuid)`;
    sql(`BEGIN; ${withdrawal}; ROLLBACK;`);
    await test(other.access_token, account2.sub);
    assert.equal(await generation(), previous);
    sql(withdrawal);
    assert.equal(await generation(), undefined);
    await test(other.access_token);
    assert.ok((await beginDevice(local)).location);
    const next = await generation();
    assert.ok(next && next !== previous);
    sql(withdrawal);
    assert.equal(await generation(), next);
    console.log('OK rollback preserves access and stale withdrawal cannot remove a new grant');
}
try {
    await setup();
    await exercise();
} finally {
    for (const child of processes) child.stdin.end();
    server?.closeAllConnections();
    server?.close();
    if (container) docker('rm', '-f', '-v', container);
    rmSync(dir, { recursive: true, force: true });
}
