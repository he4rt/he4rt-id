import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { URI } from 'otpauth';
import { issuer, passwordOnly } from '../settings.mjs';

const register = issuer + '/register';
const login = issuer + '/login';

export function fixture(prefix) {
    return {
        email: prefix + '-' + randomUUID() + '@example.test',
        password: randomUUID() + 'Aa!7',
        name: 'Teste ' + prefix,
    };
}

export async function password(page, profile, create = false) {
    await page.goto(create ? register : login);
    if (create) {
        await page.locator('[name=name]').fill(profile.name);
        await page.locator('input[name=password_confirmation]').fill(profile.password);
    }
    await page.locator('input[name=email]').fill(profile.email);
    await page.locator('input[name=password]').fill(profile.password);
    await page.getByRole('button', { name: create ? 'Criar conta' : 'Entrar', exact: true }).click();
}

export async function signIn(page, profile, create = false) {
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
