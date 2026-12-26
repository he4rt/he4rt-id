import assert from 'node:assert/strict';

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** Every field on screen must exist in a real ID token, with the same kind of value. */
function assertSameFields(shown, issued, path = 'id_token') {
    for (const [field, value] of Object.entries(shown)) {
        const at = `${path}.${field}`;
        assert.ok(field in issued, `${at} não existe no token`);
        if (value !== null && typeof value === 'object') {
            assertSameFields(value, issued[field], at);
        } else if (value === null) {
            assert.equal(issued[field], null, `${at} chega preenchido`);
        } else {
            assert.match(value, uuid);
            assert.match(issued[field], uuid, at);
        }
    }
}

async function openScene(browser, issuer, reducedMotion) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion });
    const page = await context.newPage();
    await page.goto(issuer + '/');
    const scene = page.getByTestId('scene');
    await scene.scrollIntoViewIfNeeded();
    const step = (name) => page.locator(`[data-testid=scene][data-step="${name}"]`).waitFor();
    return { context, page, scene, step };
}

async function watchStory(browser, issuer) {
    const { context, page, scene, step } = await openScene(browser, issuer, 'no-preference');
    const { height } = await scene.boundingBox();
    const finishFrame = () =>
        page.evaluate(() => {
            document.querySelector('.scene-fill[data-fill=current]').getAnimations()[0].finish();
        });
    await page.locator('[data-testid=scene][data-running=true]').waitFor();
    for (const next of ['login', 'consent', 'arrived', 'returned', 'second-consent', 'linked']) {
        await finishFrame();
        await step(next);
        assert.equal((await scene.boundingBox()).height, height, next);
    }
    await finishFrame();
    await scene.getByRole('button', { name: 'Ver de novo' }).click();
    await step('before');
    await scene.getByRole('button', { name: 'Pausar' }).click();
    await page.locator('[data-testid=scene][data-running=false]').waitFor();
    await scene.getByRole('button', { name: 'Continuar' }).waitFor();
    await context.close();
}

async function stepThroughByKeyboard(browser, issuer, claims, otherClaims) {
    const { context, page, scene, step } = await openScene(browser, issuer, 'reduce');
    const press = async (name) => {
        await scene.getByRole('button', { name }).focus();
        await page.keyboard.press('Enter');
    };
    await press(/^Quadro 2/);
    await press('Entrar com He4rt ID');
    await step('consent');
    await press('Recusar');
    await scene.getByText('Você recusou.', { exact: false }).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent.includes('Entrar com He4rt ID'));
    await page.keyboard.press('Enter');
    await press('Permitir acesso');
    await step('arrived');
    assertSameFields(JSON.parse(await scene.getByTestId('received').textContent()), claims);
    await press(/^Quadro 6/);
    await press('Permitir acesso');
    await step('linked');
    const identifiers = await scene.getByTestId('shared-identifier').allTextContents();
    assert.equal(identifiers.length, 2);
    assert.equal(identifiers[0] === identifiers[1], claims.sub === otherClaims.sub);
    await context.close();
}

export async function playScene(browser, issuer, claims, otherClaims) {
    await Promise.all([watchStory(browser, issuer), stepThroughByKeyboard(browser, issuer, claims, otherClaims)]);
}

export async function startFromLanding(browser, issuer, submit) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(issuer + '/');
    await page.getByRole('link', { name: 'Criar conta e copiar o prompt' }).click();
    await page.waitForURL(issuer + '/register?start=app');
    await submit(page);
    await page.waitForURL(issuer + '/app/developers');
    await page.getByText(`Leia ${issuer}/llms.txt`, { exact: false }).waitFor();
    await context.close();
}
