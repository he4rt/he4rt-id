import assert from 'node:assert/strict';
import { randomUUID, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { localTransport } from '../../products/oidc.mjs';
import { issuer, origins, secret } from '../settings.mjs';

const transport = localTransport(issuer);
const get = (path) => transport(issuer + path, {});
const credentials = (client, password) => 'Basic ' + Buffer.from(client + ':' + password).toString('base64');
const approved = credentials('academy', secret('academy'));
const pair = { sub: randomUUID(), session: randomUUID() };
const post = (path, authorization, data = pair, extra = {}) =>
    transport(issuer + path, {
        method: 'POST',
        headers: { authorization, 'content-type': 'application/x-www-form-urlencoded', ...extra },
        body: new URLSearchParams(data),
    });

await test('A borda HTTPS restringe rotas, métodos e origem', async () => {
    for (const path of [
        '/app/identity-proof',
        '/internal/identity/rotation',
        '/admin',
        '/admin/setup/mail',
        '/app/teams',
        '/app/account/consent',
    ]) {
        assert.equal((await get(path)).status, 404);
    }
    assert.equal((await post('/admin/identity/keys', approved)).status, 403);
    assert.equal((await post('/app/account/consent', approved, {}, { origin: origins.conf })).status, 403);
    const discovery = await (await get('/.well-known/openid-configuration')).json();
    assert.equal(discovery.issuer, issuer);
    assert.equal(discovery.jwks_uri, issuer + '/jwks.json');
    assert.ok((await (await get('/jwks.json')).json()).keys.length);
});

await test('A conferência de sessões exige credencial do produto sem contexto de navegador', async () => {
    const path = '/session/check';
    for (const auth of [
        credentials('external', 'unknown'),
        credentials('academy', '0'.repeat(64)),
        'Basic not-valid',
    ]) {
        assert.equal((await post(path, auth)).status, 401);
    }
    for (const headers of [{ cookie: 'browser=1' }, { origin: issuer }]) {
        assert.equal((await post(path, approved, pair, headers)).status, 401);
    }
    assert.equal((await post(path, approved, { ...pair, session: 'wrong' })).status, 400);
    const response = await post(path, approved);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('set-cookie'), null);
    assert.deepEqual(await response.json(), { active: false });
    assert.equal((await post('/token', credentials('unknown', 'unknown'))).status, 401);
    assert.equal((await get('/userinfo')).status, 401);
});

await test('A autorização valida o retorno antes de enviar erros ao cliente', async () => {
    const random = () => randomBytes(32).toString('base64url');
    const request = {
        client_id: 'academy',
        redirect_uri: origins.academy + '/callback',
        scope: 'openid',
        response_type: 'code',
        code_challenge_method: 'S256',
        code_challenge: random(),
        state: random(),
        nonce: random(),
    };
    const silent = await post('/authorize', approved, { ...request, prompt: 'none' }, { origin: origins.academy });
    assert.equal(silent.status, 303);
    assert.equal(new URL(silent.headers.get('location')).searchParams.get('error'), 'login_required');
    const path = (data) => '/authorize?' + new URLSearchParams({ ...request, ...data });
    assert.equal((await get(path({ redirect_uri: origins.conf + '/callback' }))).status, 400);
    assert.equal((await get(path({}) + '&state=duplicate')).status, 400);
    for (const [fields, error] of [
        [{ prompt: 'none' }, 'login_required'],
        [{ scope: 'openid roles' }, 'invalid_scope'],
        [{ response_type: 'token' }, 'unsupported_response_type'],
        ...[
            { nonce: '' },
            { nonce: 'n'.repeat(256) },
            { max_age: '-1' },
            { code_challenge: '' },
            { code_challenge_method: 'plain' },
            { unknown: '1' },
            { prompt: 'select_account' },
        ].map((data) => [data, 'invalid_request']),
    ]) {
        const response = await get(path(fields));
        assert.equal(response.status, 303);
        const redirect = new URL(response.headers.get('location'));
        assert.equal(redirect.origin + redirect.pathname, request.redirect_uri);
        assert.equal(redirect.searchParams.get('error'), error);
        assert.equal(redirect.searchParams.get('state'), request.state);
    }
});
