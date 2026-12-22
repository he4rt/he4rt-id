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
const project = 'Projeto ' + run.slice(0, 8);
const sandbox = { name: appName, environment: 'Teste', callback };
const production = { name: appName + ' Produção', environment: 'Produção', callback: callback + '/production' };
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

function application(page, client) {
    return page.locator('article[data-client-id="' + client + '"]');
}

async function fillApplication(page, app) {
    const form = page.locator('form[action="/app/developers"]');
    await form.locator('[name=name]').fill(app.name);
    await form.locator('[name=project]').fill(project);
    await form.getByText(app.environment, { exact: true }).click();
    assert.equal(
        await form.locator('input[name=environment]:checked').inputValue(),
        app.environment === 'Produção' ? 'production' : 'sandbox',
    );
    await form.locator('[name=callback]').fill(app.callback);
    return form;
}

async function createClient(page, app) {
    const form = await fillApplication(page, app);
    const submit = form.getByRole('button', { name: 'Cadastrar aplicação', exact: true });
    if (app === sandbox) {
        const invalid = app.callback + '?param=1';
        await form.locator('[name=callback]').fill(invalid);
        await submit.click();
        await form.locator('[name=callback][aria-invalid=true]').waitFor();
        assert.equal(await form.locator('[name=name]').inputValue(), app.name);
        assert.equal(await form.locator('[name=callback]').inputValue(), invalid);
        await form.locator('[name=callback]').fill(app.callback);
    }
    await submit.click();
    const issued = page.getByRole('region', { name: 'Credenciais emitidas' });
    await issued.getByText(app.name + ' · ' + app.environment, { exact: true }).waitFor();
    const client = await issued.locator('#client-id').textContent();
    const value = issued.locator('#client-secret');
    assert.equal(await value.getAttribute('aria-hidden'), 'true');
    await issued.getByRole('button', { name: 'Mostrar', exact: true }).click();
    assert.equal(await value.getAttribute('aria-hidden'), 'false');
    const secret = await value.textContent();
    await issued.getByRole('button', { name: 'Ocultar', exact: true }).click();
    assert.equal(await value.getAttribute('aria-hidden'), 'true');
    assert.match(client, /^app[a-f0-9]{24}$/);
    assert.ok(/^[a-f0-9]{64}$/.test(secret));
    await issued.getByRole('button', { name: 'Já salvei' }).click();
    await issued.waitFor({ state: 'detached' });
    const card = application(page, client);
    await page.waitForFunction((id) => document.activeElement?.getAttribute('data-client-id') === id, client);
    await card.getByRole('heading', { name: app.name, exact: true }).waitFor();
    await card.getByText(app.environment + ' · ' + project, { exact: true }).waitFor();
    await card.getByText(app.callback, { exact: true }).waitFor();
    await card.getByText('Em revisão', { exact: true }).waitFor();
    return { client, secret };
}

async function rejectDuplicate(page) {
    const form = await fillApplication(page, {
        ...production,
        name: appName + ' Outro',
        callback: callback + '/duplicate',
    });
    await form.getByRole('button', { name: 'Cadastrar aplicação', exact: true }).click();
    await form.getByText('O projeto já tem um cliente nesse ambiente.', { exact: false }).waitFor();
    assert.equal(await page.locator('#client-secret').count(), 0);
    assert.equal(await page.locator('article[data-client-id]').count(), 2);
}

async function authorize(client, redirect = callback) {
    const verifier = oidc.randomPKCECodeVerifier();
    const nonce = oidc.randomNonce();
    const state = oidc.randomState();
    const url = new URL('/authorize', id);
    url.search = new URLSearchParams({
        client_id: client,
        redirect_uri: redirect,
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

async function blocked(api, client, redirect) {
    const { url } = await authorize(client, redirect);
    assert.equal((await api.get(url.href)).status(), 400);
}

async function disable(page, client) {
    const card = application(page, client);
    await card.getByRole('button', { name: 'Desativar', exact: true }).click();
    const dialog = page.getByRole('alertdialog');
    await dialog.getByRole('button', { name: 'Desativar aplicação', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    await card.getByText('Desativada', { exact: true }).waitFor();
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

    const [redirect] = await Promise.all([
        page.waitForResponse((r) => r.url() === id + '/app/account/consent' && r.request().method() === 'POST'),
        page.locator('[name=choice][value=' + choice + ']').click(),
    ]);
    assert.equal(redirect.status(), 409);
    const target = new URL(redirect.headers()['x-inertia-location']);
    assert.equal(target.origin + target.pathname, callback);
    assert.equal(target.hash, '');
    assert.deepEqual(target.searchParams.getAll('state'), [state]);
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
    assert.ok(!('he4rt_session' in tokens));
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

async function withdraw(page, client) {
    const grant = page.locator('[data-grant="' + client + '"]');
    const button = grant.getByRole('button', { name: 'Retirar acesso' });
    const dialog = page.getByRole('alertdialog');
    await button.click();
    await dialog.waitFor();
    await dialog.getByText(new URL(callback).host, { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction((el) => el === document.activeElement, await button.elementHandle());
    await button.click();
    await dialog.getByRole('button', { name: 'Retirar acesso' }).click();
    await grant.waitFor({ state: 'detached' });
}

async function inspectDirectory(page, client, productionClient) {
    const filters = page.getByRole('group', { name: 'Filtrar por ambiente' });
    const apps = page.getByRole('searchbox', { name: 'Buscar aplicações' });
    await filters.getByRole('button', { name: 'Teste', exact: true }).click();
    await apps.fill('TERCEIRO.localhost');
    const card = application(page, client);
    await card.waitFor();
    assert.equal(await application(page, productionClient).count(), 0);
    const refresh = page.getByRole('button', { name: 'Atualizar', exact: true });
    const warning = page.getByText('Dados desatualizados', { exact: true });
    await page.route(id + '/app/developers', (route) => route.fulfill({ status: 503, body: 'Serviço indisponível' }), {
        times: 1,
    });
    await refresh.click();
    await warning.waitFor();
    assert.equal(await apps.inputValue(), 'TERCEIRO.localhost');
    assert.equal(await card.getByRole('button', { name: 'Trocar segredo' }).count(), 0);
    await refresh.click();
    await warning.waitFor({ state: 'detached' });
    await card.getByRole('button', { name: 'Trocar segredo' }).waitFor();
    assert.equal(await apps.inputValue(), 'TERCEIRO.localhost');
    assert.equal(await application(page, productionClient).count(), 0);
    await apps.fill('inexistente.example');
    await page.getByRole('button', { name: 'Limpar filtros' }).click();
    await application(page, productionClient).waitFor();
    const settings = card.getByRole('button', { name: 'Configuração do cliente' });
    await settings.click();
    const config = JSON.parse(await card.locator('code').filter({ hasText: 'redirect_uri' }).textContent());
    assert.deepEqual(config, {
        issuer: id,
        client_id: client,
        redirect_uri: callback,
        response_type: 'code',
        scope: 'openid',
        code_challenge_method: 'S256',
        token_endpoint_auth_method: 'client_secret_basic',
    });
    const field = card.getByLabel('Conferir URL de retorno');
    for (const [value, expected] of [
        [callback + '/', 'barra no fim'],
        [callback.replace('19990', '19991'), 'porta é diferente'],
        [callback.replace('terceiro', 'outro'), 'domínio é diferente'],
        [callback + '/auth', 'caminho é diferente'],
        [callback + '?test=1', 'sem parâmetros'],
        [callback, 'corresponde exatamente'],
    ]) {
        await field.fill(value);
        await card.getByText(expected, { exact: false }).waitFor();
    }
    await settings.click();
}

async function exercise(page, api, credentials, published) {
    const { client } = credentials;
    step('Recusar outro cadastro no mesmo ambiente mesmo com nome e retorno diferentes');
    await rejectDuplicate(page);
    step('Aprovar somente Teste e manter Produção em revisão');
    await blocked(api, client, callback);
    await blocked(api, published.client, production.callback);
    execFileSync('./scripts/he4rt-id', ['approve', client], {
        cwd: fileURLToPath(new URL('../../../', import.meta.url)),
        stdio: 'ignore',
        timeout: 30000,
    });
    await page.goto(id + '/app/developers');
    await application(page, client).getByText('Ativa', { exact: true }).waitFor();
    await application(page, published.client).getByText('Em revisão', { exact: true }).waitFor();
    await blocked(api, published.client, production.callback);
    assert.equal(await page.locator('#client-secret').count(), 0);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: /Ver minhas aplicações/ }).click();
    await page.waitForFunction(
        () =>
            document.activeElement?.id === 'registered-apps' &&
            document.activeElement.getBoundingClientRect().top < 100,
    );
    step('Filtrar por ambiente e diagnosticar divergências no retorno');
    await inspectDirectory(page, client, published.client);
    step('Recusar o primeiro pedido e autorizar outro com PKCE S256');
    await consent(page, client, 'deny');
    const grant = await consent(page, client, 'allow');
    step('Trocar código com Basic e consultar o identificador em /userinfo');
    const userinfo = await exchange(api, credentials, grant);

    step('Retirar a concessão e verificar as duas réplicas de /userinfo');
    const pending = await page.context().newPage();
    const previous = await authorize(client);
    previous.url.searchParams.set('prompt', 'consent');
    await pending.goto(previous.url.href);
    const allow = pending.locator('[name=choice][value=allow]');
    await allow.waitFor();
    await page.goto(id + '/app');
    const search = page.getByRole('searchbox', { name: 'Buscar conexões' });
    await search.fill('inexistente.example');
    await page.getByRole('button', { name: 'Ver todas', exact: true }).click();
    await search.fill('terceiro.localhost');
    assert.equal(await page.locator('[data-grant]').count(), 1);
    await withdraw(page, client);
    await page.locator('[data-grant="developers"]').waitFor();
    for (let i = 0; i < 2; i++) {
        const invalid = await userinfo();
        assert.equal(invalid.status(), 401);
        assert.equal((await invalid.json()).error, 'invalid_token');
    }
    step('Impedir que uma aba antiga conceda o acesso retirado');
    const [expired] = await Promise.all([pending.waitForResponse(id + '/app/account/consent'), allow.click()]);
    assert.equal(expired.status(), 400);
    await pending.getByText('Não foi possível confirmar a decisão.', { exact: false }).waitFor();
    await pending.close();
    const { url, state } = await authorize(client);
    url.searchParams.set('prompt', 'none');
    const silent = await page.request.get(url.href, { maxRedirects: 0 });
    const target = validateRedirect(silent, state);
    assert.equal(target.searchParams.get('error'), 'consent_required');
    assert.ok(!target.searchParams.has('code'));
    step('Autorizar de novo sem revalidar o token anterior');
    const renewed = await consent(page, client, 'allow');
    const renewedInfo = await exchange(api, credentials, renewed);
    assert.equal((await userinfo()).status(), 401);
    assert.equal((await renewedInfo()).status(), 200);
}

async function suite(page, api) {
    page.setDefaultTimeout(15000);
    await page.route(
        (url) => url.origin + url.pathname === callback,
        (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Retorno local</h1>' }),
    );
    step('Confirmar acesso HTTPS ao ID pelo backend do cliente');
    assert.equal((await api.get('/health')).status(), 200);
    step('Criar conta diretamente no ID e abrir o Developers por SSO');
    await register(page);
    step('Cadastrar Teste e Produção no mesmo projeto com retornos e credenciais próprios');
    const credentials = await createClient(page, sandbox);
    const { client } = credentials;
    const published = await createClient(page, production);
    assert.ok(client !== published.client && credentials.secret !== published.secret);
    try {
        await exercise(page, api, credentials, published);
    } finally {
        await page.goto(id + '/app/developers');
        await disable(page, published.client);
        await disable(page, client);
    }
    step('Verificar o bloqueio dos dois ambientes desativados');
    await blocked(api, client, callback);
    await blocked(api, published.client, production.callback);
}

let browser, api;
try {
    browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    });
    const context = await browser.newContext({ ignoreHTTPSErrors: false });
    const page = await context.newPage();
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
