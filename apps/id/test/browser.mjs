import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { URI } from 'otpauth';
import { passwordOnly } from '../settings.mjs';
import { chromium } from 'playwright';

const id = 'https://id.he4rt.localhost:19443';
const academy = 'https://academy.he4rt.localhost:19101';
const conf = 'https://conf.he4rt.localhost:19102';
const email = 'teste-' + randomUUID() + '@example.test';
const password = randomUUID() + 'aA!2';
let stage = 'Iniciar Chromium';

function step(name) {
    stage = name;
    console.log('→', name);
}

function transaction(page, path) {
    const url = new URL(page.url());
    assert.equal(url.origin, id);
    assert.equal(url.pathname, path);
    const tx = url.searchParams.get('tx');
    assert.match(tx, /^[a-zA-Z0-9_-]{43}$/);
    return tx;
}

async function dashboard(page, origin, role) {
    await page.waitForURL(origin + '/');
    await page.getByTestId('dashboard').waitFor();
    assert.equal(await page.getByTestId('role').textContent(), role);
}

async function fits(page) {
    assert.ok(
        await page.evaluate(async () => {
            await document.fonts.ready;
            return document.documentElement.scrollWidth <= window.innerWidth;
        }),
    );
}

async function submitPassword(page, tx, register = false) {
    const field = (name) => page.locator('input[name="' + name + '"]');
    if (register) {
        await field('name').fill('Teste Navegador');
        await field('password_confirmation').fill(password);
    }
    await field('email').fill(email);
    await field('password').fill(password);
    await page.getByRole('button', { name: register ? 'Criar conta' : 'Entrar', exact: true }).click();
    if (passwordOnly) return dashboard(page, academy, 'Estudante');
    await page.waitForURL(id + '/app/two-factor?tx=' + tx);
}

async function totpPost(page, tx, action, button) {
    const [response] = await Promise.all([
        page.waitForResponse(
            (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/app/two-factor/totp/' + action,
        ),
        page.getByRole('button', { name: button, exact: true }).click(),
    ]);
    assert.equal(response.url(), id + '/app/two-factor/totp/' + action + '?tx=' + tx);
    assert.equal(response.status(), 200);
    return response;
}

async function enroll(page, tx) {
    const options = await totpPost(page, tx, 'options', 'Configurar autenticador');
    const totp = URI.parse((await options.json()).uri);
    const period = totp.period * 1000;
    let last = -1;
    return async (page, tx) => {
        const input = page.locator('input[autocomplete="one-time-code"]');
        await input.waitFor();
        // Cada código só vale uma vez. Poupar também o último segundo da janela.
        const now = Date.now();
        const next = (Math.floor(now / period) + 1) * period;
        if (Math.floor(now / period) === last || next - now < 1000) await wait(next - now + 1);
        const timestamp = Date.now();
        last = Math.floor(timestamp / period);
        await input.fill(totp.generate({ timestamp }));
        await totpPost(page, tx, 'verify', 'Confirmar código');
        await dashboard(page, academy, 'Estudante');
    };
}

async function rotate(page) {
    const kids = () =>
        page.evaluate(async () => {
            const response = await fetch('/jwks.json', { cache: 'no-store' });
            return (await response.json()).keys.map((key) => key.kid);
        });
    const before = await kids();
    execFileSync('./scripts/he4rt-id', ['rotate'], {
        cwd: fileURLToPath(new URL('../../../', import.meta.url)),
        stdio: 'ignore',
        timeout: 30000,
    });
    const after = await kids();
    assert.ok(after.includes(before[0]));
    assert.ok(!before.includes(after[0]));
}

async function suite(browser) {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
    });
    context.setDefaultTimeout(15000);
    const challenges = [];
    context.on('request', (request) => {
        if (request.url().startsWith(id + '/app/two-factor')) challenges.push(request.method());
    });
    const first = await context.newPage();
    const second = await context.newPage();
    await second.setViewportSize({ width: 375, height: 812 });

    step('Abrir duas transações independentes antes do cadastro');
    await first.goto(academy + '/login');
    await second.goto(conf + '/login');
    const tx = transaction(first, '/login');
    assert.notEqual(tx, transaction(second, '/login'));
    await second.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
    await fits(second);

    step(
        passwordOnly ? 'Cadastrar pela Academy apenas com senha' : 'Cadastrar pela Academy e configurar o autenticador',
    );
    await first.getByRole('link', { name: 'Criar conta', exact: true }).click();
    await first.waitForURL(id + '/register?tx=' + tx);
    await submitPassword(first, tx, true);
    const verify = passwordOnly ? null : await enroll(first, tx);
    if (verify) await verify(first, tx);

    step('Rotacionar a chave e retomar a aba da Conf por SSO');
    await rotate(second);
    await second.reload();
    await dashboard(second, conf, 'Participante');
    await fits(second);

    step('Concluir uma aula e conferir a agenda independente da Conf');
    const lesson = first.locator('form[action="/selection/1"] button');
    await lesson.click();
    assert.equal(await lesson.getAttribute('aria-pressed'), 'true');
    assert.equal(await first.getByRole('progressbar').getAttribute('value'), '1');
    await second.reload();
    assert.equal(await second.getByRole('progressbar').getAttribute('value'), '0');
    const talk = second.locator('form[action="/selection/2"] button');
    await talk.click();
    assert.equal(await talk.getAttribute('aria-pressed'), 'true');
    assert.equal(await second.getByRole('progressbar').getAttribute('value'), '1');
    await fits(second);

    step('Recusar acesso ao estúdio e testar o papel local de instrutor');
    assert.equal((await first.goto(academy + '/studio')).status(), 403);
    await first.goto(academy);
    await first.getByTestId('toggle-role').click();
    await dashboard(first, academy, 'Instrutor');
    await first.getByTestId('studio').click();
    await first.waitForURL(academy + '/studio');
    await first.getByRole('heading', { name: 'Sala de instrutores' }).waitFor();
    await second.reload();
    await dashboard(second, conf, 'Participante');

    step('Encerrar apenas a sessão da Academy e retornar por SSO após rotação');
    await first.getByTestId('logout').click();
    await first.getByTestId('login').waitFor();
    await second.reload();
    await dashboard(second, conf, 'Participante');
    await first.getByTestId('login').click();
    await dashboard(first, academy, 'Instrutor');
    await first.getByTestId('toggle-role').click();
    await dashboard(first, academy, 'Estudante');

    step('Recusar consentimento sem perder a sessão local');
    await first.goto(academy + '/login?prompt=consent');
    assert.equal(new URL(first.url()).origin, id);
    await first.locator('[name=choice][value=deny]').click();
    await first.waitForURL(academy + '/?notice=access_denied');
    await first.getByTestId('login-error').waitFor();
    await first.getByTestId('dashboard').waitFor();

    for (const query of ['prompt=login', 'max_age=0']) {
        step((passwordOnly ? 'Confirmar senha com ' : 'Confirmar senha e novo TOTP com ') + query);
        await first.goto(academy + '/login?' + query);
        assert.equal(new URL(first.url()).origin, id);
        await first.locator('[name=choice][value=reauth]').click();
        const fresh = transaction(first, '/login');
        await submitPassword(first, fresh);
        if (verify) await verify(first, fresh);
    }

    step('Encerrar a sessão central e exigir login no modo silencioso');
    await second.goto(id + '/app');
    await fits(second);
    await second.locator('form[action="/logout"] button').click();
    await second.waitForURL(id + '/');
    await second.goto(conf + '/login?prompt=none');
    assert.equal(second.url(), conf + '/?notice=login_required');
    await second.getByTestId('login-error').waitFor();
    await second.getByTestId('dashboard').waitFor();
    await first.reload();
    await dashboard(first, academy, 'Estudante');
    if (passwordOnly) assert.deepEqual(challenges, []);
    await context.close();
}

let browser;
try {
    browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    });
    await suite(browser);
    console.log('He4rt ID, Academy e Conf verificados no Chromium.');
} catch (error) {
    // Mensagens de erro do Playwright podem incluir valores de formulários e URLs de retorno.
    console.error('Falha em', stage, error.name, error.stack?.match(/browser\.mjs:\d+:\d+/)?.[0]);
    process.exitCode = 1;
} finally {
    await browser?.close();
}
