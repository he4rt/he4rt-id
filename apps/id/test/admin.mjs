import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { URI } from 'otpauth';
import { chromium } from 'playwright';
import { issuer, origins, passwordOnly } from '../settings.mjs';

const admin = issuer + '/admin/identity';
const register = issuer + '/register';
const login = issuer + '/login';
const directory = issuer + '/app/developers';
let stage = 'Iniciar Chromium';

function step(message) {
    stage = message;
    console.log('→', message);
}

function fixture(prefix) {
    return {
        email: prefix + '-' + randomUUID() + '@example.test',
        password: randomUUID() + 'Aa!7',
        name: 'Teste ' + prefix,
    };
}

function operator(action, email) {
    execFileSync('./scripts/he4rt-id', [action, email], {
        cwd: fileURLToPath(new URL('../../../', import.meta.url)),
        stdio: 'ignore',
        timeout: 30000,
    });
}

async function password(page, profile, create = false) {
    await page.goto(create ? register : login);
    if (create) {
        await page.locator('[name=name]').fill(profile.name);
        await page.locator('input[name=password_confirmation]').fill(profile.password);
    }
    await page.locator('input[name=email]').fill(profile.email);
    await page.locator('input[name=password]').fill(profile.password);
    await page.getByRole('button', { name: create ? 'Criar conta' : 'Entrar', exact: true }).click();
}

async function signIn(page, profile, create = false) {
    await password(page, profile, create);
    if (!passwordOnly) {
        await page.waitForURL(issuer + '/app/two-factor');
        if (create) {
            const [options] = await Promise.all([
                page.waitForResponse(issuer + '/app/two-factor/totp/options'),
                page.getByRole('button', { name: 'Configurar autenticador' }).click(),
            ]);
            assert.equal(options.status(), 200);
            profile.totp = URI.parse((await options.json()).uri);
        }
        const field = page.locator('input[autocomplete=one-time-code]');
        await field.waitFor();
        const period = profile.totp.period * 1000;
        const now = Date.now();
        const remaining = period - (now % period);
        if (remaining < 1000 || profile.last === Math.floor(now / period)) await wait(remaining + 1);
        const timestamp = Date.now();
        profile.last = Math.floor(timestamp / period);
        await field.fill(profile.totp.generate({ timestamp }));
        await page.getByRole('button', { name: 'Confirmar código' }).click();
    }
    await page.waitForURL(issuer + '/app');
}

async function createClient(page) {
    const run = randomUUID();
    await page.goto(directory);
    await page.locator('input[name=name]').fill('Teste ' + run.slice(0, 12));
    await page.locator('input[name=callback]').fill('https://terceiro.localhost:19990/admin/' + run);
    await page.getByRole('button', { name: 'Cadastrar aplicação', exact: true }).click();
    const id = (await page.locator('#client-id').textContent()).trim();
    assert.match(id, /^app[a-f0-9]{24}$/);
    return id;
}

async function confirm(page, container, trigger, action, notice) {
    const button = container.getByRole('button', { name: trigger, exact: true });
    await button.click();
    const modal = page.getByRole('alertdialog');
    await modal.getByRole('button', { name: action, exact: true }).click();
    await page.getByText(notice, { exact: true }).waitFor();
    await modal.waitFor({ state: 'hidden' });
}

async function review(page, client, trigger, notice, status) {
    await page.goto(admin + '?section=clients&q=' + client);
    const item = page.getByRole('listitem').filter({ has: page.getByText(client, { exact: true }) });
    await confirm(page, item, trigger, trigger + ' aplicação', notice);
    await item.getByText(status, { exact: true }).waitFor();
    await page.goto(admin + '?section=audit&q=' + client);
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
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const member = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
        await page.getByRole('heading', { name: 'Central de identidade' }).waitFor();

        step('Aprovar, desativar e recusar cadastros sintéticos com auditoria');
        await signIn(member, user, true);
        const client = await createClient(member);
        await review(page, client, 'Aprovar', 'Aplicação aprovada.', 'Ativa');
        await review(page, client, 'Desativar', 'Aplicação desativada.', 'Desativada');
        await review(page, await createClient(member), 'Recusar', 'Aplicação recusada.', 'Recusada');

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
