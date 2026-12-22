import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createPublicKey, randomUUID, verify } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import * as oidc from 'openid-client';
import { URI } from 'otpauth';
import { passwordOnly } from '../settings.mjs';
import { chromium, request } from 'playwright';

const id = 'https://id.he4rt.localhost:19443';
const developers = 'https://developers.he4rt.localhost:19103';
const run = randomUUID();
const callback = 'https://terceiro.localhost:19990/callback/' + run;
const appName = 'Clube ' + run.slice(0, 8);
let stage = 'Iniciar Chromium';

function step(name) {
    stage = name;
    console.log('→', name);
}

async function register(page) {
    await page.goto(id);
    await page.getByRole('link', { name: 'Criar conta', exact: true }).click();
    const password = randomUUID() + 'aA!2';
    const fields = {
        name: 'Teste Publicador',
        email: 'publicador-' + run + '@example.test',
        password,
        password_confirmation: password,
    };
    for (const [name, value] of Object.entries(fields)) {
        await page.locator('input[name="' + name + '"]').fill(value);
    }
    await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
    if (!passwordOnly) {
        await page.waitForURL((url) => url.origin === id && url.pathname === '/app/two-factor');
        const [options] = await Promise.all([
            page.waitForResponse(
                (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/app/two-factor/totp/options',
            ),
            page.getByRole('button', { name: 'Configurar autenticador' }).click(),
        ]);
        assert.equal(options.status(), 200);
        const totp = URI.parse((await options.json()).uri);
        const input = page.locator('input[autocomplete="one-time-code"]');
        await input.waitFor();
        const period = totp.period * 1000;
        const remaining = period - (Date.now() % period);
        if (remaining < 1000) await wait(remaining + 1);
        await input.fill(totp.generate());
        await page.getByRole('button', { name: 'Confirmar código' }).click();
    }
    await page.waitForURL(id + '/app');
    await page
        .getByText(passwordOnly ? 'Teste local · Somente senha' : 'Dois fatores ativos', { exact: true })
        .waitFor();
    await page
        .getByRole('main')
        .locator('a[href="' + developers + '"]')
        .click();
    await page.locator('a[href="/login"]').click();
    await page.waitForURL(id + '/app/developers');
}

async function createClient(page) {
    const form = page.locator('form[action="/app/developers"]');
    await form.locator('[name=name]').fill(appName);
    const invalid = callback + '?param=1';
    await form.locator('[name=callback]').fill(invalid);
    await form.getByRole('button').click();
    await form.locator('[name=callback][aria-invalid=true]').waitFor();
    assert.equal(await form.locator('[name=name]').inputValue(), appName);
    assert.equal(await form.locator('[name=callback]').inputValue(), invalid);
    await form.locator('[name=callback]').fill(callback);
    await form.getByRole('button').click();
    const client = await page.locator('#client-id').textContent();
    const value = page.locator('#client-secret');
    assert.equal(await value.getAttribute('aria-hidden'), 'true');
    await page.getByRole('button', { name: 'Mostrar', exact: true }).click();
    assert.equal(await value.getAttribute('aria-hidden'), 'false');
    const secret = await value.textContent();
    await page.getByRole('button', { name: 'Ocultar', exact: true }).click();
    assert.equal(await value.getAttribute('aria-hidden'), 'true');
    assert.match(client, /^app[a-f0-9]{24}$/);
    assert.ok(secret);
    await page.getByText('Em revisão', { exact: true }).waitFor();
    return { client, secret };
}

async function authorize(client) {
    const verifier = oidc.randomPKCECodeVerifier();
    const nonce = oidc.randomNonce();
    const state = oidc.randomState();
    const url = new URL('/authorize', id);
    url.search = new URLSearchParams({
        client_id: client,
        redirect_uri: callback,
        response_type: 'code',
        ui_locales: 'pt-BR',
        display: 'page',
        claims_locales: 'pt-BR',
        acr_values: passwordOnly ? 'urn:example:password' : 'urn:example:mfa',
        scope: 'openid',
        state,
        nonce,
        code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
        code_challenge_method: 'S256',
    });
    return { url, verifier, nonce, state };
}

function validateRedirect(response, state) {
    assert.equal(response.status(), 303);
    const target = new URL(response.headers().location);
    assert.equal(target.origin + target.pathname, callback);
    assert.equal(target.hash, '');
    assert.deepEqual(target.searchParams.getAll('state'), [state]);
    return target;
}

async function consent(page, client, choice) {
    const { url, state, nonce, verifier } = await authorize(client);
    assert.equal((await page.goto(url.href)).status(), 200);
    await page.getByRole('heading', { name: 'Entrar em ' + appName + '?' }).waitFor();

    // O Playwright só intercepta a primeira URL de uma cadeia de redirecionamentos.
    // Preserve o POST real e siga o Location validado como uma nova navegação local.
    let redirect;
    await page.route(
        (url) => url.origin === id && url.pathname === '/decision',
        async (route) => {
            redirect = await route.fetch({ maxRedirects: 0 }).catch(() => null);
            await route.fulfill({
                contentType: 'text/html',
                body: '<title>Decisão enviada</title>',
            });
        },
        { times: 1 },
    );
    await page.locator('[name=choice][value=' + choice + ']').click();
    assert.ok(redirect);
    const target = validateRedirect(redirect, state);
    await page.goto(target.href);
    await page.getByRole('heading', { name: 'Retorno local' }).waitFor();
    const params = new URL(page.url()).searchParams;
    if (choice === 'deny') {
        assert.equal(params.get('error'), 'access_denied');
        assert.ok(!params.has('code'));
        return;
    }
    assert.ok(!params.has('error'));
    assert.equal(params.getAll('code').length, 1);
    const code = params.get('code');
    assert.ok(code);
    return { code, nonce, verifier };
}

async function exchange(api, credentials, grant) {
    const { client, secret } = credentials;
    const basic = Buffer.from(client + ':' + secret).toString('base64');
    const response = await api.post('/token', {
        headers: { Authorization: 'Basic ' + basic },
        form: {
            grant_type: 'authorization_code',
            code: grant.code,
            redirect_uri: callback,
            code_verifier: grant.verifier,
        },
    });
    assert.equal(response.status(), 200);
    const tokens = await response.json();
    assert.ok(tokens.access_token && tokens.id_token);
    assert.equal(tokens.token_type.toLowerCase(), 'bearer');
    const [header, payload, signature] = tokens.id_token.split('.');
    const { alg, kid } = JSON.parse(Buffer.from(header, 'base64url'));
    assert.equal(alg, 'RS256');
    const { keys } = await (await api.get('/jwks.json')).json();
    const jwk = keys.find((key) => key.kid === kid && key.alg === alg && key.use === 'sig');
    assert.ok(jwk);
    const key = createPublicKey({ key: jwk, format: 'jwk' });
    assert.ok(verify('RSA-SHA256', Buffer.from(header + '.' + payload), key, Buffer.from(signature, 'base64url')));
    const claims = JSON.parse(Buffer.from(payload, 'base64url'));
    assert.equal(claims.nonce, grant.nonce);
    assert.equal(claims.iss, id);
    assert.deepEqual([claims.aud].flat(), [client]);
    assert.ok(claims.sub);
    const userinfo = () => api.get('/userinfo', { headers: { Authorization: 'Bearer ' + tokens.access_token } });
    const info = await userinfo();
    assert.equal(info.status(), 200);
    assert.deepEqual(await info.json(), { sub: claims.sub });
    return userinfo;
}

async function confirm(page, action, field, client) {
    const form = page.locator('form[action="/' + action + '"]').filter({
        has: page.locator('input[name="' + field + '"][value="' + client + '"]'),
    });
    const button = form.getByRole('button');
    const dialog = page.getByRole('dialog');
    await button.click();
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await button.evaluate((element) => element === document.activeElement));
    await button.click();
    await dialog.locator('[data-accept]').click();
}

async function suite(page, api) {
    page.setDefaultTimeout(15000);
    await page.route(
        (url) => url.origin + url.pathname === callback,
        (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Retorno local</h1>' }),
    );
    step('Criar conta diretamente no ID e abrir o Developers por SSO');
    await register(page);
    step('Cadastrar aplicação e verificar bloqueio até a aprovação');
    const credentials = await createClient(page);
    const { client } = credentials;
    const blocked = async () => {
        const { url } = await authorize(client);
        assert.equal((await api.get(url.href)).status(), 400);
    };
    await blocked();
    execFileSync('./scripts/he4rt-id', ['approve', client], {
        cwd: fileURLToPath(new URL('../../../', import.meta.url)),
        stdio: 'ignore',
        timeout: 30000,
    });
    await page.goto(id + '/app/developers');
    await page.getByText('Ativa', { exact: true }).waitFor();
    assert.equal(await page.locator('#client-secret').count(), 0);

    step('Recusar o primeiro pedido e autorizar outro com PKCE S256');
    await consent(page, client, 'deny');
    const grant = await consent(page, client, 'allow');
    step('Trocar código com Basic e consultar o identificador em /userinfo');
    const userinfo = await exchange(api, credentials, grant);

    step('Retirar a concessão e verificar as duas réplicas de /userinfo');
    await page.goto(id + '/app');
    await confirm(page, 'revoke', 'client', client);
    await page.waitForURL(id + '/app?removed=1');
    for (let i = 0; i < 2; i++) {
        const invalid = await userinfo();
        assert.equal(invalid.status(), 401);
        assert.equal((await invalid.json()).error, 'invalid_token');
    }
    const { url, state } = await authorize(client);
    url.searchParams.set('prompt', 'none');
    const silent = await page.request.get(url.href, { maxRedirects: 0 });
    const target = validateRedirect(silent, state);
    assert.equal(target.searchParams.get('error'), 'consent_required');
    assert.ok(!target.searchParams.has('code'));

    step('Desativar a aplicação e verificar bloqueio no emissor');
    await page.goto(id + '/app/developers');
    const card = page.locator('[data-client-id="' + client + '"]');
    await card.getByRole('button', { name: 'Desativar', exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Desativar aplicação', exact: true }).click();
    await page.getByText('Desativada', { exact: true }).waitFor();
    await blocked();
}

let browser, api;
try {
    browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    });
    const page = await browser.newPage({ ignoreHTTPSErrors: false });
    // O backend do terceiro não participa da sessão do navegador.
    api = await request.newContext({ baseURL: id, ignoreHTTPSErrors: false, maxRedirects: 0 });
    await suite(page, api);
    console.log('He4rt Developers e cliente externo verificados.');
} catch (error) {
    console.error('Falha em', stage, error.name, error.stack?.match(/developers\.mjs:\d+:\d+/)?.[0]);
    process.exitCode = 1;
} finally {
    await api?.dispose();
    await browser?.close();
}
