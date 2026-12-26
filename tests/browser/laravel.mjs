// Signs in to a Laravel application through its He4rt ID package: `npm run test:laravel`.
// Needs PHP and `composer install` in packages/laravel-he4rt-id-sdk.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright';
import { checkGuide } from './docs.mjs';

const binary = process.env.TEST_BINARY ?? 'target/debug/he4rt-id';
const php = process.env.PHP_BINARY ?? 'php';
const sdk = 'packages/laravel-he4rt-id-sdk';
const directory = mkdtempSync(join(tmpdir(), 'he4rt-id-laravel-'));
const stdio = ['ignore', 'ignore', 'inherit'];
const key = () => 'base64:' + randomBytes(32).toString('base64');

async function freePort() {
    const probe = createServer().listen(0, '127.0.0.1');
    await once(probe, 'listening');
    const { port } = probe.address();
    probe.close();
    await once(probe, 'close');
    return port;
}

async function answers(url, server) {
    for (let attempt = 0; ; attempt++) {
        const ready = await fetch(url).then(
            (response) => response.ok,
            () => false,
        );
        if (ready) return;
        assert.ok(attempt < 100 && server.exitCode === null, `${url} não respondeu.`);
        await wait(100);
    }
}

const [idPort, clubPort] = [await freePort(), await freePort()];
const issuer = `http://localhost:${idPort}`;
const club = `http://localhost:${clubPort}`;
const idEnv = {
    ...process.env,
    APP_NAME: 'He4rt ID',
    APP_ENV: 'local',
    APP_DEBUG: 'false',
    APP_KEY: key(),
    APP_URL: issuer,
    SERVER_HOST: '127.0.0.1',
    SERVER_PORT: String(idPort),
    HE4RT_ID: 'true',
    HE4RT_ID_LOCAL_PASSWORD_ONLY: 'true',
    DB_CONNECTION: 'sqlite',
    DATABASE_URL: `sqlite://${directory}/id.sqlite?mode=rwc&journal_mode=wal`,
    SESSION_DRIVER: 'database',
    CACHE_STORE: 'database',
    FEATURE_STORE: 'database',
    QUEUE_CONNECTION: 'sync',
    MAIL_MAILER: 'log',
    INERTIA_SSR: 'false',
    LOG_LEVEL: 'warn',
};

const servers = [];
let browser;
let page;
try {
    execFileSync(binary, ['migrate'], { env: idEnv, stdio });
    servers.push(spawn(binary, { env: idEnv, stdio }));
    await answers(issuer + '/up', servers[0]);
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    page = await browser.newPage();
    page.setDefaultTimeout(10000);

    console.log('→ Cadastrar o app no ambiente de teste');
    const member = {
        name: 'Ana',
        email: `ana-${randomUUID()}@example.test`,
        password: randomBytes(18).toString('hex'),
    };
    await page.goto(issuer + '/register');
    for (const [name, value] of Object.entries({ ...member, password_confirmation: member.password }))
        await page.locator(`input[name=${name}]`).fill(value);
    await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
    await page.waitForURL(issuer + '/app');
    await page.goto(issuer + '/app/developers/create');
    await page.locator('input[name=name]').fill('Clube Laravel');
    await page.locator('input[name=callback]').fill(club + '/auth/he4rt/callback');
    await page.getByRole('button', { name: 'Cadastrar aplicação', exact: true }).click();
    const clientId = await page.locator('#client-id').textContent();
    await page.getByText('Ambiente de teste (sandbox)', { exact: true }).waitFor();
    await checkGuide(page, '/docs/apps/publicacao#registre-a-versão-pública');
    await page.getByRole('button', { name: 'Mostrar', exact: true }).click();
    const secret = await page.locator('#client-secret').textContent();
    if (process.env.SCREENSHOTS)
        await page.screenshot({ path: join(process.env.SCREENSHOTS, 'app.png'), fullPage: true });

    const clubEnv = {
        ...process.env,
        TESTBENCH_WORKING_PATH: resolve(sdk),
        APP_KEY: key(),
        APP_URL: club,
        SESSION_DRIVER: 'cookie',
        CACHE_STORE: 'array',
        HE4RT_ID_ISSUER: issuer,
        HE4RT_ID_CLIENT_ID: clientId,
        HE4RT_ID_CLIENT_SECRET: secret,
    };
    // `testbench serve` hides these variables from the application, and so does the default `variables_order`.
    const skeleton = 'vendor/orchestra/testbench-core/laravel';
    const options = ['-d', 'variables_order=EGPCS', '-S', `localhost:${clubPort}`, '-t', `${skeleton}/public`];
    servers.push(spawn(php, [...options, `${skeleton}/server.php`], { cwd: sdk, env: clubEnv, stdio: 'ignore' }));
    await answers(club, servers[1]);

    async function enter(choice) {
        await page.goto(club);
        await page.getByRole('link', { name: 'Entrar com He4rt ID' }).click();
        if (choice) {
            await page.getByText('Aplicação de teste', { exact: true }).waitFor();
            if (process.env.SCREENSHOTS)
                await page.screenshot({ path: join(process.env.SCREENSHOTS, 'consent.png'), fullPage: true });
            await page.getByRole('button', { name: choice, exact: true }).click();
        }
        await page.waitForURL(club + '/');
        return page.locator('p').textContent();
    }

    console.log('→ Recusar, entrar e voltar com a mesma identidade');
    assert.equal(await enter('Recusar'), 'Você recusou o acesso.');
    const subject = await enter('Permitir acesso');
    assert.match(subject, /^[0-9a-f-]{36}$/);
    assert.equal(await enter(), subject);
    console.log('Login em Laravel verificado no Chromium.');
} catch (error) {
    console.error(
        'Falha em',
        page?.url().split('?')[0],
        (
            await page
                ?.locator('body')
                .innerText()
                .catch(() => '')
        )?.slice(0, 400),
    );
    throw error;
} finally {
    await browser?.close();
    for (const server of servers.filter(({ exitCode }) => exitCode === null)) {
        server.kill();
        await once(server, 'exit');
    }
    rmSync(directory, { recursive: true, force: true });
}
