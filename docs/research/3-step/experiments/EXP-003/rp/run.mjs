import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import * as oidc from 'openid-client';
import { chromium } from 'playwright';

const issuer = 'https://localhost:19443';
const servers = [];
const clients = ['academy', 'conf'];
let step = 'inicialização';

// Cookies não distinguem portas. Os nomes de teste distinguem os dois RPs no loopback.
function browserCookie(req, key) {
    const field = req.headers.cookie?.split('; ').find((part) => part.startsWith(key + '='));
    return field?.slice(key.length + 1);
}

async function startRP(name, port) {
    const secret = process.env[name.toUpperCase() + '_SECRET'];
    assert.ok(secret);
    const base = 'http://127.0.0.1:' + port;
    const redirect = base + '/callback';
    const config = await oidc.discovery(
        new URL(issuer),
        name,
        { id_token_signed_response_alg: 'RS256' },
        oidc.ClientSecretBasic(secret),
        { execute: [oidc.enableNonRepudiationChecks] },
    );
    const metadata = config.serverMetadata();
    assert.equal(metadata.issuer, issuer);
    for (const endpoint of ['token_endpoint', 'authorization_endpoint', 'jwks_uri', 'userinfo_endpoint']) {
        assert.equal(new URL(metadata[endpoint]).origin, issuer);
    }
    assert.ok(metadata.code_challenge_methods_supported.includes('S256'));
    const keys = createRemoteJWKSet(new URL(metadata.jwks_uri));
    const attempts = new Map();
    const sessions = new Map();
    const roles = new Map();
    const sid = name + '_sid';
    const tx = name + '_tx';

    async function callback(req, res, url) {
        const cookie = browserCookie(req, tx);
        const pending = attempts.get(cookie);
        attempts.delete(cookie);
        if (!pending || pending.expectedState !== url.searchParams.get('state'))
            return res.writeHead(400).end('state recusado');
        const { scenario, checks } = pending;
        const exchange = () => oidc.authorizationCodeGrant(config, url, checks);
        if (scenario === 'consent' || scenario === 'none') {
            const expected = scenario === 'consent' ? 'access_denied' : 'login_required';
            assert.equal(url.searchParams.has('code'), false);
            await assert.rejects(exchange, (e) => e instanceof oidc.AuthorizationResponseError && e.error === expected);
            return res.end(expected);
        }
        if (scenario === 'bad-verifier') {
            checks.pkceCodeVerifier = oidc.randomPKCECodeVerifier();
            await assert.rejects(exchange, (e) => e instanceof oidc.ResponseBodyError && e.error === 'invalid_grant');
            return res.end('invalid_grant');
        }
        if (scenario === 'bad-nonce') {
            checks.expectedNonce = oidc.randomNonce();
            await assert.rejects(
                exchange,
                (e) => e.code === 'OAUTH_JWT_CLAIM_COMPARISON_FAILED' && e.cause?.cause?.claim === 'nonce',
            );
            return res.end('nonce recusado');
        }
        const tokens = await exchange();
        const claims = tokens.claims();
        assert.ok(claims?.sub);
        assert.equal(claims.nonce, checks.expectedNonce);
        assert.deepEqual([claims.aud].flat(), [name]);
        for (const obj of [claims, claims.identity, claims.identity?.attributes]) {
            for (const field of ['email', 'roles', 'permissions']) assert.equal(obj?.[field] ?? null, null);
        }
        assert.equal(tokens.refresh_token, undefined);
        const options = { issuer, algorithms: ['RS256'] };
        await jwtVerify(tokens.id_token, keys, { ...options, audience: name });
        await assert.rejects(
            jwtVerify(tokens.id_token, keys, { ...options, audience: clients.find((id) => id !== name) }),
            (e) => e.code === 'ERR_JWT_CLAIM_VALIDATION_FAILED' && e.claim === 'aud',
        );
        const info = await oidc.fetchUserInfo(config, tokens.access_token, claims.sub);
        assert.deepEqual(Object.keys(info), ['sub']);
        const user = JSON.stringify([claims.iss, claims.sub]);
        if (!roles.has(user)) roles.set(user, name === 'academy' ? 'instrutor' : 'participante');
        const session = oidc.randomState();
        sessions.delete(browserCookie(req, sid));
        sessions.set(session, user);
        res.setHeader('Set-Cookie', sid + '=' + session + '; HttpOnly; Path=/; SameSite=Lax');
        res.writeHead(303, { Location: '/me' }).end();
    }

    async function handle(req, res) {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Referrer-Policy', 'no-referrer');
        if (req.headers.host !== new URL(base).host) return res.writeHead(400).end();
        const url = new URL(req.url, base);
        if (url.pathname === '/start') {
            const scenario = url.searchParams.get('scenario');
            const expectedNonce = oidc.randomNonce();
            const expectedState = oidc.randomState();
            const pkceCodeVerifier = oidc.randomPKCECodeVerifier();
            const code_challenge = await oidc.calculatePKCECodeChallenge(pkceCodeVerifier);
            const params = {
                redirect_uri: redirect,
                scope: 'openid',
                state: expectedState,
                nonce: expectedNonce,
                code_challenge,
                code_challenge_method: 'S256',
            };
            if (['consent', 'none'].includes(scenario)) params.prompt = scenario;
            const key = oidc.randomState();
            attempts.set(key, { scenario, expectedState, checks: { pkceCodeVerifier, expectedState, expectedNonce } });
            res.setHeader('Set-Cookie', tx + '=' + key + '; HttpOnly; Path=/callback; SameSite=Lax');
            return res.writeHead(302, { Location: oidc.buildAuthorizationUrl(config, params).href }).end();
        }
        if (url.pathname === '/callback') return callback(req, res, url);
        const session = browserCookie(req, sid);
        if (url.pathname === '/logout' && req.method === 'POST') {
            sessions.delete(session);
            return res.writeHead(204).end();
        }
        if (url.pathname === '/me') return res.end(roles.get(sessions.get(session)) ?? 'visitante');
        res.writeHead(404).end();
    }
    const server = createServer((req, res) => {
        handle(req, res).catch((error) => {
            // Não expor tokens, URLs de retorno ou estado de autenticação em caso de falha.
            console.error(
                name,
                error.name,
                error.code ?? '',
                error.cause?.code ?? '',
                error.stack?.match(/run.mjs:\d+/)?.[0] ?? '',
            );
            res.writeHead(500).end('erro');
        });
    });
    server.listen(port, '127.0.0.1');
    await once(server, 'listening');
    servers.push(server);
    return { base, sessions, roles };
}

async function exercise(context) {
    const a = await startRP('academy', 19101);
    const b = await startRP('conf', 19102);
    const tabA = await context.newPage();
    const tabB = await context.newPage();
    async function text(page, expected) {
        await page.waitForFunction((value) => document.body.innerText.trim() === value, expected);
    }
    async function me(page, rp, expected) {
        await page.goto(rp.base + '/me');
        await text(page, expected);
    }
    async function post(url) {
        const response = await context.request.post(url, { maxRedirects: 0 });
        assert.equal(response.status(), 204);
    }
    step = 'cadastro e segundo fator em duas abas';
    await tabA.goto(a.base + '/start');
    await tabA.locator('#register').click();
    await tabA.locator('#verify').waitFor();
    await tabB.goto(b.base + '/start');
    await tabB.locator('#register').waitFor();
    assert.equal(a.sessions.size + b.sessions.size, 0);
    await tabA.locator('#verify').click();
    await text(tabA, 'instrutor');
    assert.equal(b.sessions.size, 0);
    await tabB.locator('#register').click();
    await tabB.locator('#verify').click();
    await text(tabB, 'participante');
    assert.equal(a.sessions.size, 1);
    assert.equal(b.sessions.size, 1);
    const user = [...a.roles.keys()][0];
    assert.ok(b.roles.has(user));
    console.log('OK duas tentativas, Discovery, S256, Basic, nonce, JWKS, audiência e UserInfo');
    step = 'isolamento de roles e logout local';
    a.roles.set(user, 'aluno');
    await me(tabA, a, 'aluno');
    await me(tabB, b, 'participante');
    await post(b.base + '/logout');
    await me(tabB, b, 'visitante');
    await me(tabA, a, 'aluno');
    console.log('OK isolamento da permissão e da sessão local');
    step = 'state divergente no callback';
    const started = await context.request.get(b.base + '/start', { maxRedirects: 0 });
    assert.equal(started.status(), 302);
    const refused = await context.request.get(b.base + '/callback?error=access_denied&state=incorreto');
    assert.equal(refused.status(), 400);
    assert.equal(b.sessions.size, 0);
    console.log('OK state divergente recusado');
    for (const [scenario, expected] of [
        ['consent', 'access_denied'],
        ['bad-verifier', 'invalid_grant'],
        ['bad-nonce', 'nonce recusado'],
    ]) {
        step = scenario;
        await tabB.goto(b.base + '/start?scenario=' + scenario);
        if (scenario === 'consent') await tabB.locator('#deny').click();
        await text(tabB, expected);
        assert.equal(b.sessions.size, 0);
        console.log('OK', expected);
    }
    step = 'SSO da Conf';
    await tabB.goto(b.base + '/start');
    await text(tabB, 'participante');
    assert.equal(b.roles.size, 1);
    step = 'logout central e prompt=none';
    await post(issuer + '/logout');
    await me(tabA, a, 'aluno');
    await me(tabB, b, 'participante');
    await post(b.base + '/logout');
    await tabB.goto(b.base + '/start?scenario=none');
    await text(tabB, 'login_required');
    assert.equal(b.sessions.size, 0);
    console.log('OK SSO, saída central preserva sessões locais e impede login silencioso');
}

let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium' });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    context.setDefaultTimeout(8000);
    await exercise(context);
} catch (error) {
    console.error('Falha na etapa', step, error.name, error.code ?? '', error.cause?.code ?? '');
    process.exitCode = 1;
} finally {
    await browser?.close();
    for (const server of servers) server.close();
}
