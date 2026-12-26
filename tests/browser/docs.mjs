import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function documentation(browser, issuer) {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const button = (name) => page.getByRole('button', { name, exact: true });
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
    const missing = await page.goto(issuer + '/docs/ausente');
    assert.equal(missing.status(), 404);
    await page.getByRole('link', { name: 'Abrir documentação' }).click();
    await page.waitForURL(issuer + '/docs');
    await page.goto(issuer + '/');
    for (const region of ['banner', 'contentinfo']) {
        const docs = page.getByRole(region).getByRole('link', { name: 'Documentação', exact: true });
        assert.equal(await docs.getAttribute('href'), '/docs');
    }
    await page.getByRole('banner').getByRole('link', { name: 'Documentação' }).click();
    await page.waitForURL(issuer + '/docs');
    await page.locator('article a[href="/docs/api/mcp#consulte-os-guias"]').click();
    await page.waitForURL(issuer + '/docs/api/mcp#consulte-os-guias');
    await page.locator('#consulte-os-guias').waitFor();
    const menu = page.getByRole('navigation', { name: 'Documentação', exact: true });
    await menu.getByRole('link', { name: 'Primeiro login' }).click();
    await page.waitForURL(issuer + '/docs/quickstart');
    await page.locator('article pre').first().waitFor();
    await button('Copiar Markdown').click();
    await page.getByText('Markdown copiado').waitFor();
    const markdown = await (await page.request.get(issuer + '/docs/quickstart.md')).text();
    assert.equal(await clipboard(), markdown);
    assert.doesNotMatch(markdown, /<\/?Step/);

    await button('Mais opções').click();
    await page.getByText('Copiar link', { exact: true }).click();
    await page.getByText('Link copiado').waitFor();
    assert.equal(await clipboard(), issuer + '/docs/quickstart');
    await button('Mais opções').click();
    const [file] = await Promise.all([
        page.waitForEvent('download'),
        page.getByText('Baixar .md', { exact: true }).click(),
    ]);
    assert.equal(file.suggestedFilename(), 'quickstart.md');
    assert.equal(await readFile(await file.path(), 'utf8'), markdown);

    const guide = issuer + '/docs/apps/registro';
    for (const hash of ['#preencha-o-formulário', '#inexistente', '#%']) {
        await page.goto(guide + '?draft=privado' + hash);
        await page.locator('article h2').first().waitFor();
        await button('Mais opções').click();
        await page.getByText('Copiar link', { exact: true }).click();
        const expected = hash.includes('formulário') ? new URL(guide + hash).href : guide;
        await page.waitForFunction(async (url) => (await navigator.clipboard.readText()) === url, expected);
        await button('Copiar Markdown').click();
        await page.getByText('Markdown copiado').waitFor();
        assert.equal(await clipboard(), await (await page.request.get(guide + '.md')).text());
    }
    const section = 'saiba-quando-o-login-começa-a-funcionar';
    await page.locator('a[href="#' + section + '"]').click();
    await page.locator('a[aria-current="location"][href="#' + section + '"]').waitFor();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const heading = await page.locator('#' + section).boundingBox();
    assert.ok(heading.y >= 72 && heading.y + heading.height <= 900);
    await page.keyboard.press('Control+k');
    for (const term of ['Laravel', 'SDK', 'Socialite']) {
        await page.getByRole('searchbox').fill(term);
        await page
            .getByRole('dialog')
            .getByRole('link', { name: /Laravel e Socialite/ })
            .waitFor();
    }
    await page.getByRole('searchbox').fill('descoberta');
    await page
        .getByRole('dialog')
        .getByRole('link', { name: /Descoberta do emissor/ })
        .click();
    await page.waitForURL(issuer + '/docs/api/discovery');
    await page.getByRole('tab', { name: 'HTTP' }).click();
    const example = page.getByRole('tabpanel');
    await example.getByRole('button', { name: 'Copiar código' }).click();
    await example.getByText('Copiado', { exact: true }).waitFor();
    assert.match(await clipboard(), /^GET \/.well-known\/openid-configuration HTTP\/1.1\nHost: /);
    await button('Usar tema claro').click();
    await button('Usar tema escuro').waitFor();

    const articles = await menu.locator('a').evaluateAll((links) => links.map((link) => link.href));
    for (const url of articles) {
        await page.goto(url);
        await page.locator('article h2').first().waitFor();
        const outline = page.getByRole('navigation', { name: 'Nesta página' });
        const links = await outline.locator('a').evaluateAll((items) => items.map((item) => item.getAttribute('href')));
        const headings = await page
            .locator('article :is(h2,h3)[id]')
            .evaluateAll((items) => items.map((item) => '#' + item.id));
        assert.deepEqual(links, headings, url);
        assert.equal(new Set(links).size, links.length);
    }
    await page.goto(issuer + '/docs/login/oidc#pkce');
    await page.locator('#pkce').waitFor();
    await page.locator('article figure img').waitFor();
    await page.locator('article figure img').evaluate((image) => image.decode());
    await page.locator('a[aria-current="location"][href="#pkce"]').waitFor();
    const position = await page.locator('#pkce').boundingBox();
    assert.ok(position.y >= 72 && position.y < 900);

    for (const [width, height] of [
        [1440, 900],
        [1024, 768],
        [768, 1024],
        [390, 844],
    ]) {
        await page.setViewportSize({ width, height });
        await page.goto(issuer + '/docs/quickstart');
        await page.locator('article pre').first().waitFor();
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').innerText(), 'Pular para o artigo');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        assert.ok(await button('Copiar Markdown').evaluate((button) => button === document.activeElement));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), String(width));
    }
    await button('Nesta página').click();
    await page.getByRole('menuitem', { name: 'Confirme que funcionou' }).click();
    await page.waitForURL(issuer + '/docs/quickstart#confirme-que-funcionou');
    await button('Abrir menu').click();
    await button('Fechar menu').click();
    await button('Abrir menu').click();
    await page.getByRole('dialog').getByRole('link', { name: 'Tokens pessoais' }).click();
    await page.waitForURL(issuer + '/docs/api/me');
    await page.locator('article pre').first().waitFor();
    assert.deepEqual(errors, []);
    await context.close();
}

export async function checkGuide(page, path) {
    const origin = new URL(page.url()).origin;
    const link = page.locator(`a[href="${path}"]`);
    await link.scrollIntoViewIfNeeded();
    const scroll = await page.evaluate(() => window.scrollY);
    const [guide] = await Promise.all([page.waitForEvent('popup'), link.click()]);
    try {
        assert.equal(guide.url(), new URL(path, origin).href);
        const id = path.split('#')[1];
        await guide.locator(`article :is(h2,h3)[id="${id}"]`).waitFor();
        await guide.waitForFunction((id) => {
            const heading = document.getElementById(id).getBoundingClientRect();
            return (
                heading.top >= document.querySelector('header').getBoundingClientRect().bottom &&
                heading.bottom <= innerHeight
            );
        }, id);
        assert.ok(await guide.evaluate(() => !document.referrer && !window.opener), path);
    } finally {
        await guide.close();
    }
    assert.equal(await page.evaluate(() => window.scrollY), scroll, path);
}
