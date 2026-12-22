import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { issuer, origins } from '../settings.mjs';
import { fixture, signIn } from './account.mjs';

const security = issuer + '/app/account/security';
const login = issuer + '/login';
let stage = 'Iniciar Chromium';
function step(name) {
    stage = name;
    console.log('→', name);
}

async function confirm(page, trigger, action) {
    await page.getByRole('button', { name: trigger, exact: true }).click();
    const modal = page.getByRole('alertdialog');
    await modal.getByRole('button', { name: action, exact: true }).click();
    await modal.waitFor({ state: 'hidden' });
}

async function suite(browser) {
    const profile = fixture('dispositivos');
    const primary = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const secondary = await browser.newPage();
    for (const page of [primary, secondary]) page.context().setDefaultTimeout(15000);
    step('Proteger a conta e listar duas sessões independentes');
    for (const path of ['/internal', '/app/identity-proof', '/admin/setup/mail']) {
        assert.equal((await primary.request.get(issuer + path)).status(), 404);
    }
    await primary.goto(security);
    await primary.waitForURL(login);
    await signIn(primary, profile, true);
    await signIn(secondary, profile);
    await primary.goto(security);
    const devices = primary.getByTestId('device');
    await devices.nth(1).waitFor();
    assert.equal(await devices.count(), 2);
    assert.ok(
        await primary.evaluate(async () => {
            await document.fonts.ready;
            return document.documentElement.scrollWidth <= window.innerWidth;
        }),
    );

    step('Encerrar somente a sessão do segundo dispositivo');
    await confirm(primary, 'Encerrar sessão', 'Encerrar sessão');
    await devices.nth(1).waitFor({ state: 'detached' });
    assert.equal(await devices.count(), 1);
    await secondary.goto(security);
    await secondary.waitForURL(login);
    await primary.reload();
    await devices.first().waitFor();
    assert.equal(await devices.count(), 1);

    step('Abrir dois produtos após novo login do segundo dispositivo');
    await signIn(secondary, profile);
    const academy = await primary.context().newPage();
    const conf = await secondary.context().newPage();
    await academy.goto(origins.academy + '/login');
    await academy.getByTestId('toggle-role').click();
    await academy.getByTestId('role').filter({ hasText: 'Instrutor' }).waitFor();
    await conf.goto(origins.conf + '/login');
    await conf.getByTestId('dashboard').waitFor();
    await primary.reload();
    await devices.nth(1).waitFor();

    step('Sair de todos os dispositivos e negar a próxima leitura ou gravação nos produtos');
    await confirm(primary, 'Sair de todos os dispositivos', 'Sair de todos');
    await primary.waitForURL(login);
    await secondary.goto(security);
    await secondary.waitForURL(login);
    const denied = await academy.request.post(origins.academy + '/role', {
        headers: { origin: origins.academy },
        maxRedirects: 0,
    });
    assert.equal(denied.status(), 403);
    for (const page of [academy, conf]) {
        await page.reload();
        await page.getByTestId('login').waitFor();
        assert.equal(await page.getByTestId('dashboard').count(), 0);
    }

    step('Preservar as permissões locais ao entrar novamente');
    await signIn(primary, profile);
    await academy.goto(origins.academy + '/login');
    await academy.getByTestId('dashboard').waitFor();
    assert.equal(await academy.getByTestId('role').textContent(), 'Instrutor');
    await conf.reload();
    await conf.getByTestId('login').waitFor();
}

let browser;
try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' });
    await suite(browser);
    console.log('Sessões individuais e saída global verificadas no Chromium.');
} catch (error) {
    console.error('Falha em', stage, error.name, error.stack?.match(/(?:sessions|account)\.mjs:\d+:\d+/)?.[0]);
    process.exitCode = 1;
} finally {
    await browser?.close();
}
