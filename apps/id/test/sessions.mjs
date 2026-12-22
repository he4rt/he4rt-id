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

async function product(browserPage, origin) {
    const page = await browserPage.context().newPage();
    await page.goto(origin + '/login');
    await page.getByTestId('dashboard').waitFor();
    return page;
}

async function deniedRoleChange(page) {
    const denied = await page.request.post(origins.academy + '/role', {
        headers: { origin: origins.academy },
        maxRedirects: 0,
    });
    assert.equal(denied.status(), 403);
}

async function signedOut(page) {
    await page.reload();
    await page.getByTestId('login').waitFor();
    assert.equal(await page.getByTestId('dashboard').count(), 0);
}

async function suite(browser) {
    const profile = fixture('dispositivos');
    const primary = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    const secondary = await (await browser.newContext()).newPage();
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

    step('Abrir a Academy e a Conf nas duas sessões da mesma conta');
    const academy = await product(primary, origins.academy);
    const conf = await product(primary, origins.conf);
    await academy.getByTestId('toggle-role').click();
    await academy.getByTestId('role').filter({ hasText: 'Instrutor' }).waitFor();
    const remoteAcademy = await product(secondary, origins.academy);
    const remoteConf = await product(secondary, origins.conf);

    step('Encerrar a sessão do segundo dispositivo no ID e nos dois produtos');
    await confirm(primary, 'Encerrar sessão', 'Encerrar sessão');
    await devices.nth(1).waitFor({ state: 'detached' });
    assert.equal(await devices.count(), 1);
    await secondary.goto(security);
    await secondary.waitForURL(login);
    await deniedRoleChange(remoteAcademy);
    await signedOut(remoteConf);
    await signedOut(remoteAcademy);
    await primary.reload();
    await devices.first().waitFor();
    assert.equal(await devices.count(), 1);
    for (const page of [academy, conf]) {
        await page.reload();
        await page.getByTestId('dashboard').waitFor();
    }
    assert.equal(await academy.getByTestId('role').textContent(), 'Instrutor');

    step('Entrar novamente na Conf pelo segundo dispositivo');
    await signIn(secondary, profile);
    await signedOut(remoteAcademy);
    await remoteConf.goto(origins.conf + '/login');
    await remoteConf.getByTestId('dashboard').waitFor();
    await primary.reload();
    await devices.nth(1).waitFor();

    step('Sair de todos os dispositivos e negar a próxima leitura ou gravação nos produtos');
    await confirm(primary, 'Sair de todos os dispositivos', 'Sair de todos');
    await primary.waitForURL(login);
    await secondary.goto(security);
    await secondary.waitForURL(login);
    await deniedRoleChange(academy);
    for (const page of [academy, conf, remoteConf]) await signedOut(page);

    step('Preservar as permissões locais ao entrar novamente');
    await signIn(primary, profile);
    await academy.goto(origins.academy + '/login');
    await academy.getByTestId('dashboard').waitFor();
    assert.equal(await academy.getByTestId('role').textContent(), 'Instrutor');
    await signedOut(remoteConf);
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
