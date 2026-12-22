import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { calculatePKCECodeChallenge } from 'openid-client';
import { chromium } from 'playwright';
import { issuer, origins } from '../settings.mjs';
import { fixture, password, signIn } from './account.mjs';

const admin = issuer + '/admin/identity';
const login = issuer + '/login';
const directory = issuer + '/app/developers';
let stage = 'Iniciar Chromium';

function step(message) {
    stage = message;
    console.log('→', message);
}

function operator(action, email) {
    execFileSync('./scripts/he4rt-id', [action, email], {
        cwd: fileURLToPath(new URL('../../../', import.meta.url)),
        stdio: 'ignore',
        timeout: 30000,
    });
}

function checkProps(props) {
    assert.ok(!/"(?:secret|client_secret|clientSecret|credentials)":/.test(JSON.stringify(props)));
}

async function issue(page, button) {
    const [response] = await Promise.all([
        page.waitForResponse(
            (r) => r.url() === directory && r.request().method() === 'GET' && r.headers()['x-inertia'],
        ),
        button.click(),
    ]);
    const { props, flash } = await response.json();
    checkProps(props);
    const { clientId, secret } = flash.credentials;
    assert.ok(secret && !JSON.stringify(props).includes(secret));
    assert.match(clientId, /^app[a-f0-9]{24}$/);
    assert.equal(await page.locator('#client-id').textContent(), clientId);
    const value = page.locator('#client-secret');
    assert.equal(await value.getAttribute('aria-hidden'), 'true');
    assert.ok(!(await value.textContent()).includes(secret));
    await page.getByRole('button', { name: 'Mostrar', exact: true }).click();
    assert.ok((await value.textContent()) === secret);
    await page.getByRole('button', { name: 'Ocultar', exact: true }).click();
    await page.getByRole('button', { name: 'Já salvei', exact: true }).click();
    await value.waitFor({ state: 'detached' });
    return { clientId, secret };
}

async function createClient(page) {
    const run = randomUUID();
    const callback = 'https://terceiro.localhost:19990/admin/' + run;
    await page.goto(directory);
    await page.locator('input[name=name]').fill('Teste ' + run.slice(0, 12));
    await page.locator('input[name=callback]').fill(callback);
    const credentials = await issue(page, page.getByRole('button', { name: 'Cadastrar aplicação', exact: true }));
    return { ...credentials, callback };
}

async function openDirectory(page) {
    const response = await page.goto(directory);
    assert.equal(response.status(), 200);
    await page.locator('input[name=name]').waitFor();
    const initialPage = page.locator('script[data-page="app"][type="application/json"]');
    const { props, flash } = JSON.parse(await initialPage.textContent());
    checkProps(props);
    assert.ok(!flash?.credentials);
    assert.equal(await page.locator('#client-secret').count(), 0);
    return props;
}

async function denyPublisherWrites(operatorPage, application) {
    assert.ok(Number.isSafeInteger(application.id) && application.id > 0);
    assert.equal(application.status, 'active');
    const url = directory + '/' + application.id;
    for (const [method, path] of [
        ['POST', url + '/secrets'],
        ['DELETE', url],
    ]) {
        const cookies = await operatorPage.context().cookies(path);
        const token = cookies.find((cookie) => cookie.name === 'XSRF-TOKEN');
        assert.ok(token?.value);
        const response = await operatorPage.request.fetch(path, {
            method,
            maxRedirects: 0,
            headers: {
                Accept: 'application/json',
                Origin: issuer,
                Referer: directory,
                'X-XSRF-TOKEN': decodeURIComponent(token.value),
            },
            data: { confirmed: 1 },
        });
        assert.equal(response.status(), 403);
        assert.equal(response.headers()['x-csrf-error'], undefined);
    }
}

async function publisherChecks(page, member, { clientId, callback, secret }) {
    step('Isolar a aplicação e a atividade do publicador até para outro titular com acesso administrativo');
    const other = await openDirectory(page);
    assert.equal(other.applications.length, 0);
    assert.ok(!JSON.stringify(other).includes(clientId));
    const owner = await openDirectory(member);
    assert.deepEqual(
        owner.applications.map((app) => app.clientId),
        [clientId],
    );

    step('Impedir que o operador troque o segredo ou desative uma aplicação alheia pelo Developers');
    await denyPublisherWrites(page, owner.applications[0]);

    step('Conferir o link do playground com o PKCE S256 de openid-client');
    const card = member.locator('[data-client-id="' + clientId + '"]');
    await card.getByRole('button', { name: 'Testar autorização', exact: true }).click();
    await card.getByRole('button', { name: 'Gerar URL de teste', exact: true }).click();
    const url = new URL(await card.locator('#authorization-url').textContent());
    assert.equal(url.origin + url.pathname, issuer + '/authorize');
    const params = url.searchParams;
    assert.equal(params.get('client_id'), clientId);
    assert.equal(params.get('redirect_uri'), callback);
    assert.equal(params.get('response_type'), 'code');
    assert.equal(params.get('scope'), 'openid');
    for (const name of ['state', 'nonce']) {
        assert.ok(params.get(name));
        assert.equal(params.get(name), await card.locator('#' + name).textContent());
    }
    const verifier = await card.locator('#code-verifier').textContent();
    assert.equal(params.get('code_challenge_method'), 'S256');
    assert.equal(params.get('code_challenge'), await calculatePKCECodeChallenge(verifier));
    assert.ok(!params.has('code_verifier') && !params.has('client_secret'));
    assert.ok(!url.href.includes(secret) && !url.href.includes(verifier));
    await card.getByRole('button', { name: 'Fechar teste', exact: true }).click();
    await card.locator('#code-verifier').waitFor({ state: 'detached' });

    step('Trocar o segredo e conferir a entrega única fora das propriedades da página');
    await card.getByRole('button', { name: 'Trocar segredo', exact: true }).click();
    const dialog = member.getByRole('alertdialog');
    const next = await issue(member, dialog.getByRole('button', { name: 'Trocar segredo', exact: true }));
    assert.equal(next.clientId, clientId);
    assert.ok(next.secret !== secret);
    const refreshed = await openDirectory(member);
    assert.ok(!JSON.stringify(refreshed).includes(next.secret));
}

async function confirm(page, container, trigger, action, notice) {
    const button = container.getByRole('button', { name: trigger, exact: true });
    await button.click();
    const modal = page.getByRole('alertdialog');
    await modal.getByRole('button', { name: action, exact: true }).click();
    await page.getByText(notice, { exact: true }).waitFor();
    await modal.waitFor({ state: 'hidden' });
}

async function navigation(page) {
    const menu = page.getByRole('navigation', { name: 'Administração' });
    const active = menu.locator('[aria-current=page]');
    await page.getByRole('heading', { name: 'Contas', level: 1 }).waitFor();
    assert.equal(await active.textContent(), 'Contas');
    await page.getByRole('button', { name: 'Recolher menu' }).click();
    await menu.getByRole('link', { name: 'Auditoria' }).press('Enter');
    await page.getByRole('heading', { name: 'Auditoria', level: 1 }).waitFor();
    assert.equal(await active.textContent(), 'Auditoria');
    await page.getByRole('button', { name: 'Expandir menu' }).click();

    await page.setViewportSize({ width: 390, height: 844 });
    const open = page.getByRole('button', { name: 'Abrir menu' });
    const drawer = page.getByRole('dialog', { name: 'Administração' });
    await open.press('Enter');
    await drawer.waitFor();
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    await page.waitForFunction((button) => button === document.activeElement, await open.elementHandle());
    await open.tap();
    await drawer.getByRole('link', { name: /^Em análise/ }).tap();
    await drawer.waitFor({ state: 'hidden' });
    await page.getByRole('heading', { name: 'Em análise', level: 1 }).waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    assert.match(await active.textContent(), /^Em análise/);
    await menu.getByRole('link', { name: 'Contas' }).click();
    await page.getByRole('heading', { name: 'Contas', level: 1 }).waitFor();
}

async function approveFromQueue(page, client) {
    await page.getByRole('link', { name: /^Abrir Em análise/ }).click();
    const filters = page.getByRole('navigation', { name: 'Filtrar por situação' });
    await filters.locator('[aria-current=page]').filter({ hasText: 'Em análise' }).waitFor();
    await page.locator('input[name=q]').fill(client);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get('state') === 'pending' && url.searchParams.get('q') === client);
    const active = page.getByRole('navigation', { name: 'Administração' }).locator('[aria-current=page]');
    assert.match(await active.textContent(), /^Em análise/);
    const item = page.getByRole('listitem').filter({ has: page.getByText(client, { exact: true }) });
    await confirm(page, item, 'Aprovar', 'Aprovar aplicação', 'Aplicação aprovada.');
    await page.getByText('Nenhum resultado', { exact: true }).waitFor();
    const location = new URL(page.url());
    assert.equal(location.searchParams.get('state'), 'pending');
    assert.equal(location.searchParams.get('q'), client);
    await filters.getByRole('link', { name: 'Ativas', exact: true }).click();
    await item.getByText('Ativa', { exact: true }).waitFor();
    assert.equal(await active.textContent(), 'Aplicações');
    await item.getByRole('link', { name: 'Ver auditoria' }).click();
    await page.getByText('Aplicação aprovada', { exact: true }).waitFor();
}

async function review(page, client, trigger, notice, status) {
    await page.goto(admin + '?section=clients&q=' + client);
    const item = page.getByRole('listitem').filter({ has: page.getByText(client, { exact: true }) });
    await confirm(page, item, trigger, trigger + ' aplicação', notice);
    await item.getByText(status, { exact: true }).waitFor();
    await item.getByRole('link', { name: 'Ver auditoria' }).click();
    await page.waitForURL(admin + '?section=audit&q=' + client);
    await page.getByText(notice.slice(0, -1), { exact: true }).waitFor();
}

async function rotate(page) {
    await page.goto(admin + '?section=keys');
    const keys = async () => {
        const response = await page.request.get(issuer + '/jwks.json');
        assert.equal(response.status(), 200);
        return (await response.json()).keys.map((key) => key.kid);
    };
    const previous = await keys();
    await page.getByText(previous[0], { exact: true }).waitFor();
    await confirm(page, page, 'Trocar chave', 'Confirmar troca', 'Chave de assinatura substituída.');
    const current = await keys();
    assert.ok(current.includes(previous[0]));
    assert.ok(!previous.includes(current[0]));
    await page.getByText(current[0], { exact: true }).waitFor();
    await page.goto(admin + '?section=audit&q=' + current[0]);
    await page.getByText('Chave de assinatura substituída', { exact: true }).waitFor();
}

async function suspension(page, member, user) {
    const academy = await member.context().newPage();
    const conf = await member.context().newPage();
    for (const [tab, origin] of [
        [academy, origins.academy],
        [conf, origins.conf],
    ]) {
        await tab.goto(origin + '/login');
        await tab.getByTestId('dashboard').waitFor();
    }
    await page.goto(admin);
    await page.locator('input[name=q]').fill(user.email);
    await page.getByRole('button', { name: 'Buscar', exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get('q') === user.email);
    const row = page.getByRole('listitem').filter({ hasText: user.email });
    await confirm(page, row, 'Suspender', 'Suspender conta', 'Conta suspensa.');
    const start = performance.now();
    await Promise.all(
        [academy, conf].map(async (tab) => {
            await tab.reload();
            await tab.getByTestId('login').waitFor();
            assert.equal(await tab.getByTestId('dashboard').count(), 0);
        }),
    );
    console.log('Primeira recusa nas duas aplicações após confirmação em', Math.round(performance.now() - start), 'ms');
    await member.goto(directory);
    await member.waitForURL(login);
    await password(member, user);
    await member.getByText('Sua conta foi suspensa.', { exact: false }).waitFor();
    await confirm(page, row, 'Reativar', 'Reativar conta', 'Conta reativada.');
    await academy.reload();
    await academy.getByTestId('login').waitFor();
    await signIn(member, user);
    await academy.goto(origins.academy + '/login');
    await academy.getByTestId('dashboard').waitFor();
}

async function suite(browser) {
    const actor = fixture('operador');
    const user = fixture('membro');
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true })).newPage();
    const member = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.setDefaultTimeout(15000);
    member.setDefaultTimeout(15000);
    step('Recusar um membro e exigir novo login após a promoção local');
    await signIn(page, actor, true);
    assert.equal((await page.goto(admin)).status(), 403);
    operator('admin', actor.email);
    try {
        await page.goto(admin);
        await page.waitForURL(login);
        await signIn(page, actor);
        await page.goto(admin);
        step('Navegar com o menu recolhido e abrir a fila no celular');
        await navigation(page);

        step('Aprovar, desativar e recusar cadastros sintéticos com auditoria');
        await signIn(member, user, true);
        const app = await createClient(member);
        await approveFromQueue(page, app.clientId);
        await publisherChecks(page, member, app);
        step('Desativar e recusar cadastros com auditoria');
        await review(page, app.clientId, 'Desativar', 'Aplicação desativada.', 'Desativada');
        const pending = await createClient(member);
        await review(page, pending.clientId, 'Recusar', 'Aplicação recusada.', 'Recusada');

        step('Suspender a conta com sessões abertas e exigir novo login na reativação');
        await suspension(page, member, user);
        step('Trocar a chave pelo painel e confirmar o novo identificador no JWKS e na auditoria');
        await rotate(page);
    } finally {
        operator('unadmin', actor.email);
    }
    await page.goto(admin);
    await page.waitForURL(login);
}

let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
    await suite(browser);
    console.log('He4rt Admin verificado no Chromium.');
} catch (error) {
    console.error('Falha em', stage, error.name, error.stack?.match(/admin\.mjs:\d+:\d+/)?.[0]);
    process.exitCode = 1;
} finally {
    await browser?.close();
}
