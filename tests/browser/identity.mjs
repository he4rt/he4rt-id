// Exercises He4rt ID in Chromium against the compiled server: `npm run test:id`.
// Uses a temporary SQLite database. Set TEST_DATABASE_URL to an empty PostgreSQL database to use that instead.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash, createHmac, createPublicKey, randomBytes, randomUUID, verify } from 'node:crypto';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright';
import { checkGuide, documentation } from './docs.mjs';
import { playScene, startFromLanding } from './landing.mjs';
import { connectAgent } from './mcp.mjs';

const binary = process.env.TEST_BINARY ?? 'target/debug/he4rt-id';
const directory = mkdtempSync(join(tmpdir(), 'he4rt-id-'));
const run = randomUUID();
const callback = `https://terceiro.example/callback/${run}`;
const project = `Clube ${run.slice(0, 8)}`;
const base64url = (length) => randomBytes(length).toString('base64url');

const port = await new Promise((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
        const free = probe.address().port;
        probe.close(() => resolve(free));
    });
});
// Chromium treats localhost as a secure origin, so the Secure cookies work without a certificate.
const issuer = `http://localhost:${port}`;
const env = {
    ...process.env,
    APP_NAME: 'He4rt ID',
    APP_ENV: 'local',
    APP_DEBUG: 'false',
    APP_KEY: 'base64:' + randomBytes(32).toString('base64'),
    APP_URL: issuer,
    SERVER_HOST: '127.0.0.1',
    SERVER_PORT: String(port),
    HE4RT_ID: 'true',
    HE4RT_ID_LOCAL_PASSWORD_ONLY: 'false',
    DB_CONNECTION: process.env.TEST_DATABASE_URL ? 'postgres' : 'sqlite',
    DATABASE_URL: process.env.TEST_DATABASE_URL ?? `sqlite://${directory}/id.sqlite?mode=rwc&journal_mode=wal`,
    SESSION_DRIVER: 'database',
    CACHE_STORE: 'database',
    FEATURE_STORE: 'database',
    QUEUE_CONNECTION: 'sync',
    MAIL_MAILER: 'log',
    INERTIA_SSR: 'false',
    LOG_CHANNEL: 'stderr,stdout',
    LOG_STDERR_LEVEL: 'warn',
    LOG_STDOUT_LEVEL: 'info',
};
const command = (...args) => execFileSync(binary, args, { env, stdio: ['ignore', 'ignore', 'inherit'] });

let server;
let output = '';
let stage = 'Iniciar o servidor';
function step(name) {
    stage = name;
    console.log('→', name);
}

function totp(uri, time) {
    const secret = new URL(uri).searchParams.get('secret');
    const bits = secret
        .split('')
        .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'));
    const key = Buffer.from(
        bits
            .join('')
            .match(/.{8}/g)
            .map((byte) => parseInt(byte, 2)),
    );
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(time / 30000)));
    const digest = createHmac('sha1', key).update(counter).digest();
    const code = digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff;
    return String(code % 1000000).padStart(6, '0');
}

const person = (name) => ({ name: `Teste ${name}`, email: `${name}-${run}@example.test`, password: base64url(18) });

async function sendPassword(page, profile, create) {
    if (create) {
        await page.locator('input[name=name]').fill(profile.name);
        await page.locator('input[name=password_confirmation]').fill(profile.password);
    }
    await page.locator('input[name=email]').fill(profile.email);
    await page.locator('input[name=password]').fill(profile.password);
    await page.getByRole('button', { name: create ? 'Criar conta' : 'Entrar', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/app/two-factor');
}

async function saveCodes(page) {
    const region = page.getByRole('region', { name: 'Códigos de recuperação' });
    const codes = (await region.locator('code').textContent()).split('\n');
    assert.equal(codes.length, 10);
    await page.getByRole('button', { name: 'Já guardei os códigos' }).click();
    return codes;
}

async function sendCode(page, profile, enroll) {
    if (enroll) {
        const [options] = await Promise.all([
            page.waitForResponse((response) => response.url().includes('/app/two-factor/totp/options')),
            page.getByRole('button', { name: 'Configurar autenticador' }).click(),
        ]);
        profile.totp = (await options.json()).uri;
    }
    const field = page.locator('input[autocomplete=one-time-code]');
    await field.waitFor();
    // Each code works once, so wait for the next one when this window is spent or about to end.
    const left = 30000 - (Date.now() % 30000);
    if (left < 1500 || profile.window === Math.floor(Date.now() / 30000)) await wait(left + 50);
    profile.window = Math.floor(Date.now() / 30000);
    await field.fill(totp(profile.totp, Date.now()));
    await page.getByRole('button', { name: 'Confirmar código' }).click();
    if (enroll) await saveCodes(page);
}

async function submitPassword(page, profile, create) {
    await sendPassword(page, profile, create);
    await sendCode(page, profile, create);
}

async function signIn(page, profile, create = false) {
    await page.goto(issuer + (create ? '/register' : '/login'));
    await submitPassword(page, profile, create);
    await page.waitForURL(issuer + '/app');
}

async function confirm(page, container, trigger, action) {
    await container.getByRole('button', { name: trigger, exact: typeof trigger === 'string' }).click();
    const dialog = page.getByRole('alertdialog');
    await dialog.getByRole('button', { name: action, exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
}

const kids = async (page) => {
    const response = await page.request.get(issuer + '/jwks.json');
    return (await response.json()).keys.map((key) => key.kid);
};

function authorization(clientId, scope = 'openid') {
    const verifier = base64url(48);
    const nonce = base64url(16);
    const state = base64url(16);
    const query = new URLSearchParams({
        client_id: clientId,
        redirect_uri: callback,
        response_type: 'code',
        scope,
        state,
        nonce,
        code_challenge_method: 'S256',
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    });
    return { url: `${issuer}/authorize?${query}`, verifier, nonce, state };
}

async function codeFor(page, clientId, consent, scope) {
    const request = authorization(clientId, scope);
    let target;
    if (consent) {
        await page.goto(request.url);
        await page.locator('[name=choice][value=allow]').click();
        await page.waitForURL((url) => url.href.startsWith(callback));
        target = page.url();
    } else {
        // Playwright cannot intercept the target of a redirect, and the application does not exist.
        const response = await page.request.get(request.url, { maxRedirects: 0 });
        target = response.headers().location;
        assert.ok(target?.startsWith(callback), String(response.status()));
    }
    const answer = new URL(target).searchParams;
    assert.equal(answer.get('state'), request.state);
    assert.ok(answer.get('code'));
    return { ...request, code: answer.get('code') };
}

const exchange = (page, { clientId, secret }, grant) =>
    page.request.post(issuer + '/token', {
        headers: { authorization: 'Basic ' + Buffer.from(`${clientId}:${secret}`).toString('base64') },
        form: {
            grant_type: 'authorization_code',
            code: grant.code,
            redirect_uri: callback,
            code_verifier: grant.verifier,
        },
    });

const userinfo = (page, tokens) =>
    page.request.get(issuer + '/userinfo', { headers: { authorization: 'Bearer ' + tokens.access_token } });

async function recovery(browser) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const profile = person('chave');
    const devtools = await context.newCDPSession(page);
    await devtools.send('WebAuthn.enable');
    await devtools.send('WebAuthn.addVirtualAuthenticator', {
        options: {
            protocol: 'ctap2',
            transport: 'internal',
            hasResidentKey: true,
            hasUserVerification: true,
            isUserVerified: true,
            automaticPresenceSimulation: true,
        },
    });

    step('Cadastrar uma conta com chave de acesso');
    await page.goto(issuer + '/register');
    await sendPassword(page, profile, true);
    await page.getByRole('button', { name: 'Cadastrar chave de acesso' }).click();
    const codes = await saveCodes(page);
    await page.waitForURL(issuer + '/app');

    step('Entrar com um código de recuperação em um aparelho sem a chave');
    const other = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await other.goto(issuer + '/login');
    await sendPassword(other, profile, false);
    await other.getByRole('button', { name: 'Usar um código de recuperação' }).click();
    const field = other.getByLabel('Código de recuperação');
    await field.fill('0000-0000-0000-0000');
    await other.getByRole('button', { name: 'Usar código' }).click();
    await other.getByText('Código inválido ou já utilizado.', { exact: false }).waitFor();
    await field.fill(codes[0].toUpperCase());
    await other.getByRole('button', { name: 'Usar código' }).click();
    await other.waitForURL(issuer + '/app');

    step('Encerrar as outras sessões e manter o login neste dispositivo');
    await other.goto(issuer + '/app/account/security');
    await other.getByLabel('Senha para sair dos outros dispositivos', { exact: true }).fill(profile.password);
    await other.getByRole('button', { name: 'Sair dos outros dispositivos', exact: true }).click();
    await other.getByText('Você saiu dos outros dispositivos.', { exact: true }).waitFor();
    await page.reload();
    await page.waitForURL(issuer + '/login');

    step('Trocar a chave perdida por um autenticador');
    await other.goto(issuer + '/app/account/security');
    await other.getByText('9 códigos disponíveis').waitFor();
    await other.getByRole('button', { name: 'Remover chave' }).click();
    await other.getByRole('alertdialog').getByRole('button', { name: 'Remover chave' }).click();
    await other.waitForURL((url) => url.pathname === '/app/two-factor');
    await sendCode(other, profile, true);
    await other.waitForURL(issuer + '/app/account/security');
    await other.getByText('10 códigos disponíveis').waitFor();
    await confirm(other, other, 'Gerar novos códigos', 'Gerar códigos');
    await other.getByRole('region', { name: 'Códigos de recuperação' }).locator('code').waitFor();
    await other.context().close();
    await context.close();
}

async function applications(browser) {
    const owner = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const admin = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await owner.route(callback + '**', (route) => route.fulfill({ body: 'Retorno local' }));

    step('Emitir um token após confirmar a senha e revogar o acesso à API');
    const operator = person('operador');
    const publisher = person('publicador');
    await signIn(owner, publisher, true);
    await owner.goto(issuer + '/app/account/security');
    await owner.getByRole('button', { name: 'Gerenciar tokens' }).click();
    await owner.waitForURL(issuer + '/app/confirm-password');
    await owner.getByRole('button', { name: 'Voltar para Segurança' }).click();
    await owner.waitForURL(issuer + '/app/account/security');
    await owner.goto(issuer + '/app');
    await owner.getByRole('navigation', { name: 'Nesta página' }).waitFor();
    await owner.goto(issuer + '/app/account/tokens');
    await owner.waitForURL(issuer + '/app/confirm-password');
    await owner.locator('input[name=password]').fill(publisher.password);
    await owner.getByRole('button', { name: 'Confirmar senha' }).click();
    await owner.waitForURL(issuer + '/app/account/tokens');
    await checkGuide(owner, '/docs/api/me#faça-a-consulta');
    await owner.getByLabel('Nome do token').fill('CLI do notebook');
    await owner.getByRole('button', { name: 'Criar token' }).click();
    await owner.getByRole('button', { name: 'Mostrar', exact: true }).click();
    const token = await owner.locator('#personal-token').textContent();
    const me = () => owner.request.get(issuer + '/api/me', { headers: { Authorization: 'Bearer ' + token } });
    assert.equal((await (await me()).json()).name, publisher.name);
    for (const [width, height] of [
        [390, 844],
        [768, 1024],
        [1024, 768],
        [1440, 900],
    ]) {
        await owner.setViewportSize({ width, height });
        assert.ok(await owner.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    }
    await owner.reload();
    await owner.getByLabel('Nome do token').waitFor();
    assert.equal(await owner.locator('#personal-token').count(), 0);
    await confirm(owner, owner, /^Revogar token /, 'Revogar');
    await owner.getByText('Você ainda não tem tokens.').waitFor();
    assert.equal((await me()).status(), 401);

    step('Autorizar o agente por OAuth e retirar o acesso ao MCP');
    await connectAgent(owner, issuer);

    step('Cadastrar uma aplicação a partir da documentação');
    await owner.goto(issuer + '/docs');
    await owner.getByRole('banner').getByRole('link', { name: 'Minhas aplicações' }).click();
    await owner.waitForURL(issuer + '/app/developers');
    await checkGuide(owner, '/docs/quickstart#prepare-o-projeto');
    await owner.getByRole('link', { name: 'Nova aplicação', exact: true }).click();
    await owner.waitForURL(issuer + '/app/developers/create');
    await owner.locator('input[name=name]').fill(project);
    await owner.locator('input[name=callback]').fill(callback + '?x=1');
    await checkGuide(owner, '/docs/apps/registro#preencha-o-formulário');
    await checkGuide(owner, '/docs/apps/registro#escolha-a-url-de-retorno');
    await checkGuide(owner, '/docs/apps/registro#apresente-o-projeto');
    assert.equal(await owner.locator('input[name=callback]').inputValue(), callback + '?x=1');
    await owner.getByText('Produção', { exact: true }).click();
    await owner.getByRole('button', { name: 'Cadastrar aplicação', exact: true }).click();
    await owner.getByText('Use um retorno HTTPS', { exact: false }).waitFor();
    assert.equal(owner.url(), issuer + '/app/developers/create');
    assert.equal(await owner.locator('input[name=name]').inputValue(), project);
    await owner.locator('input[name=callback]').fill(callback);
    await owner.getByLabel('Descrição', { exact: true }).fill('Encontros de leitura da comunidade');
    await owner.getByLabel('Repositório público', { exact: true }).fill('https://git.example/clube/livros');
    await owner.getByLabel('Landing page', { exact: true }).fill('https://clube.example');
    await owner.getByRole('button', { name: 'Cadastrar aplicação', exact: true }).click();
    const clientId = await owner.locator('#client-id').textContent();
    await checkGuide(owner, '/docs/apps/registro#guarde-as-credenciais');
    assert.equal(await owner.locator('[aria-controls="client-secret"]').getAttribute('aria-expanded'), 'false');
    await checkGuide(owner, '/docs/apps/registro#saiba-quando-o-login-começa-a-funcionar');
    await owner.getByRole('button', { name: 'Mostrar', exact: true }).click();
    const credentials = { clientId, secret: await owner.locator('#client-secret').textContent() };
    assert.match(credentials.secret, /^[a-f0-9]{64}$/);
    assert.equal((await owner.request.get(authorization(clientId).url)).status(), 400);

    step('Aprovar a aplicação no Admin');
    await signIn(admin, operator, true);
    command('identity:admin', operator.email);
    await signIn(admin, operator);
    await admin.goto(`${issuer}/admin/identity?section=clients&q=${clientId}`);
    const application = admin.getByRole('listitem').filter({ hasText: clientId });
    await application.getByRole('button', { name: /^Conferir cadastro / }).click();
    await confirm(admin, application, /^Aprovar /, 'Aprovar aplicação');
    await admin.getByText('Aplicação aprovada.', { exact: true }).waitFor();

    step('Publicar a página do app e consultar o projeto sem login');
    const visitor = await browser.newPage();
    const publicUrl = issuer + '/apps/' + clientId;
    assert.equal((await visitor.request.get(publicUrl)).status(), 404);
    await owner.reload();
    await owner.getByRole('button', { name: 'Configuração do cliente' }).click();
    await checkGuide(owner, '/docs/api/discovery#confira-as-opções-da-biblioteca');
    await checkGuide(owner, '/docs/apps/retorno#confira-o-endereço-no-painel');
    await owner.getByRole('button', { name: 'Guia OpenID Connect' }).click();
    await checkGuide(owner, '/docs/api/authorize#monte-o-pedido');
    await checkGuide(owner, '/docs/api/authorize#trate-o-retorno');
    await checkGuide(owner, '/docs/api/token#envie-o-formulário');
    await checkGuide(owner, '/docs/login/identidade#valide-a-resposta-no-servidor');
    await checkGuide(owner, '/docs/ajuda/erros#localize-a-falha');
    await checkGuide(owner, '/docs/apps/credenciais#troque-o-segredo');
    await checkGuide(owner, '/docs/apps/credenciais#desative-um-cadastro');
    await owner.getByRole('button', { name: 'Testar autorização' }).click();
    await checkGuide(owner, '/docs/ajuda/faq#por-que-o-painel-gerou-um-state-diferente-do-meu-app');
    await owner.getByRole('button', { name: 'Gerar URL de teste' }).click();
    await checkGuide(owner, '/docs/apps/retorno#teste-pelo-seu-app');
    await owner.getByRole('button', { name: 'Sobre o projeto' }).click();
    assert.equal(await owner.getByLabel('Landing page', { exact: true }).inputValue(), 'https://clube.example');
    await owner.getByText('Publicar página do app', { exact: true }).click();
    await owner.getByRole('button', { name: 'Salvar projeto' }).click();
    await owner.getByRole('link', { name: 'Ver página pública' }).waitFor();
    await visitor.goto(publicUrl);
    await visitor.getByRole('heading', { name: project }).waitFor();
    await visitor.getByText('Encontros de leitura da comunidade').waitFor();
    assert.equal(
        await visitor.getByRole('link', { name: /Visitar site/ }).getAttribute('href'),
        'https://clube.example',
    );
    assert.equal(
        await visitor.getByRole('link', { name: /Repositório/ }).getAttribute('href'),
        'https://git.example/clube/livros',
    );
    for (const [width, height] of [
        [1440, 900],
        [1024, 768],
        [768, 1024],
        [390, 844],
    ]) {
        for (const page of [owner, visitor]) {
            await page.setViewportSize({ width, height });
            assert.ok(
                await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
                String(width),
            );
        }
    }
    await owner.getByText('Publicar página do app', { exact: true }).click();
    await owner.getByRole('button', { name: 'Salvar projeto' }).click();
    await owner.getByRole('link', { name: 'Ver página pública' }).waitFor({ state: 'detached' });
    assert.equal((await visitor.request.get(publicUrl)).status(), 404);
    await visitor.close();

    step('Entregar a identidade uma única vez, mesmo com oito trocas simultâneas');
    const grant = await codeFor(owner, clientId, true);
    const answers = await Promise.all(Array.from({ length: 8 }, () => exchange(owner, credentials, grant)));
    const accepted = answers.filter((answer) => answer.status() === 200);
    assert.equal(accepted.length, 1, answers.map((answer) => answer.status()).join());
    const tokens = await accepted[0].json();
    const [header, payload, signature] = tokens.id_token.split('.');
    const { kid } = JSON.parse(Buffer.from(header, 'base64url'));
    const { keys } = await (await owner.request.get(issuer + '/jwks.json')).json();
    const key = createPublicKey({ key: keys.find((jwk) => jwk.kid === kid), format: 'jwk' });
    assert.ok(verify('RSA-SHA256', Buffer.from(`${header}.${payload}`), key, Buffer.from(signature, 'base64url')));
    const claims = JSON.parse(Buffer.from(payload, 'base64url'));
    assert.equal(claims.nonce, grant.nonce);
    assert.equal(claims.iss, issuer);
    assert.deepEqual(await (await userinfo(owner, tokens)).json(), { sub: claims.sub });

    step('Conferir a demonstração da entrada com os dados que os apps recebem');
    await owner.goto(issuer + '/app/developers/create');
    await owner.locator('input[name=name]').fill('Placar');
    await owner.locator('input[name=callback]').fill(callback);
    await owner.getByRole('button', { name: 'Cadastrar aplicação', exact: true }).click();
    const other = { clientId: await owner.locator('#client-id').textContent() };
    await owner.getByRole('button', { name: 'Mostrar', exact: true }).click();
    other.secret = await owner.locator('#client-secret').textContent();
    const otherTokens = await (await exchange(owner, other, await codeFor(owner, other.clientId, true))).json();
    const otherClaims = JSON.parse(Buffer.from(otherTokens.id_token.split('.')[1], 'base64url'));
    await playScene(browser, issuer, claims, otherClaims);

    step('Compartilhar o nome só depois de permitir');
    await owner.goto(authorization(other.clientId, 'openid profile').url);
    await owner.getByText('Seu nome: ' + publisher.name).waitFor();
    const named = await (
        await exchange(owner, other, await codeFor(owner, other.clientId, true, 'openid profile'))
    ).json();
    assert.deepEqual(await (await userinfo(owner, named)).json(), { sub: claims.sub, name: publisher.name });

    step('Confirmar o e-mail e voltar ao mesmo login para compartilhar');
    await owner.goto(authorization(other.clientId, 'openid email').url);
    await owner.getByRole('heading', { name: 'Confirme seu e-mail' }).waitFor();
    await owner.getByRole('button', { name: 'Enviar link', exact: true }).click();
    await owner.getByText('Pedido recebido.', { exact: false }).waitFor();
    const inbox = () => output.match(new RegExp(`${issuer}/verify-email/[^\\s"\\\\)>]+`, 'g'))?.at(-1);
    while (!inbox()) await wait(50);
    await owner.goto(inbox());
    await owner.getByText('Seu e-mail: ' + publisher.email).waitFor();
    await owner.locator('[name=choice][value=allow]').click();
    await owner.waitForURL((url) => url.href.startsWith(callback));
    const reachable = await (
        await exchange(owner, other, await codeFor(owner, other.clientId, false, 'openid email'))
    ).json();
    assert.deepEqual(await (await userinfo(owner, reachable)).json(), {
        sub: claims.sub,
        email: publisher.email,
        email_verified: true,
    });

    step('Trocar a chave e manter válidos os tokens anteriores');
    const before = await kids(admin);
    await admin.goto(issuer + '/admin/identity?section=keys');
    await confirm(admin, admin, 'Trocar chave', 'Confirmar troca');
    await admin.getByText('Chave de assinatura substituída.', { exact: true }).waitFor();
    const after = await kids(admin);
    assert.ok(after.includes(before[0]) && !before.includes(after[0]));
    assert.equal((await userinfo(owner, tokens)).status(), 200);

    step('Retirar o acesso enquanto a aplicação troca um código');
    const late = await codeFor(owner, clientId, false);
    await owner.goto(issuer + '/app');
    await owner.getByRole('link', { name: /Visitar site/ }).waitFor();
    assert.equal(await owner.getByRole('link', { name: 'Página do app' }).count(), 0);
    const [answer] = await Promise.all([
        exchange(owner, credentials, late),
        confirm(owner, owner.locator(`[data-grant="${clientId}"]`), /^Retirar acesso /, 'Retirar acesso'),
    ]);
    assert.ok([200, 400].includes(answer.status()), String(answer.status()));
    await owner.locator(`[data-grant="${clientId}"]`).waitFor({ state: 'detached' });
    if (answer.status() === 200) assert.equal((await userinfo(owner, await answer.json())).status(), 401);
    assert.equal((await userinfo(owner, tokens)).status(), 401);
}

let browser;
try {
    command('migrate');
    server = spawn(binary, { env, stdio: ['ignore', 'pipe', 'inherit'] });
    server.stdout.setEncoding('utf8').on('data', (text) => (output += text));
    for (let attempt = 0; ; attempt++) {
        if (
            await fetch(issuer + '/up').then(
                (r) => r.ok,
                () => false,
            )
        )
            break;
        assert.ok(attempt < 100 && server.exitCode === null, 'O servidor não respondeu.');
        await wait(100);
    }
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
    step('Consultar a documentação e copiar exemplos em Markdown');
    await documentation(browser, issuer);
    step('Criar a conta a partir da entrada e chegar ao prompt');
    await startFromLanding(browser, issuer, (page) => submitPassword(page, person('construtor'), true));
    for (const suite of [recovery, applications]) await suite(browser);
    console.log('He4rt ID, Developers e Admin verificados no Chromium.');
} catch (error) {
    // Playwright's messages can include form values and codes, so print only where it failed.
    const line = error.stack?.match(/identity\.mjs:\d+:\d+/)?.[0];
    console.error('Falha em', stage, error.name, error.code === 'ERR_ASSERTION' ? error.message : '', line ?? '');
    process.exitCode = 1;
} finally {
    await browser?.close();
    if (server && server.exitCode === null) {
        server.kill();
        await once(server, 'exit');
    }
    rmSync(directory, { recursive: true, force: true });
}
