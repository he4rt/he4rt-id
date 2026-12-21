import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID } from "node:crypto";

const challenge = "/app/two-factor";
const setupButton = (page) =>
    page.getByRole("button", { name: "Configurar autenticador" });

// Erros de fill podem incluir o valor digitado no relatório do Playwright.
async function fillPrivate(field, value) {
    try {
        await field.fill(value);
    } catch {
        throw new Error("Não foi possível preencher o campo protegido.");
    }
}

export async function register(page) {
    const { origin, pathname } = new URL(page.url());
    assert.equal(pathname, "/register");
    const password = "Aa1!" + randomBytes(24).toString("base64url");
    await page.locator('input[name="name"]').fill("Pessoa de teste");
    await page
        .locator('input[name="email"]')
        .fill(`teste-${randomUUID()}@example.test`);
    for (const name of ["password", "password_confirmation"]) {
        await fillPrivate(page.locator(`input[name="${name}"]`), password);
    }
    await page
        .getByRole("button", { name: "Criar conta", exact: true })
        .click();
    await page.waitForURL(
        (url) => url.origin === origin && url.pathname === challenge,
    );
    await setupButton(page).waitFor();
}

// Perfil emitido por accounts::second_factor::setup, Base32 de 20 bytes.
function setupKey(uri) {
    assert.ok(URL.canParse(uri), "URI de configuração ausente ou inválida.");
    const url = new URL(uri);
    const params = url.searchParams;
    assert.ok(url.protocol === "otpauth:" && url.hostname === "totp");
    assert.ok((params.get("algorithm") ?? "SHA1") === "SHA1");
    assert.ok((params.get("digits") ?? "6") === "6");
    assert.ok((params.get("period") ?? "30") === "30");
    const secret = params.get("secret");
    assert.ok(
        /^[A-Z2-7]{32}$/.test(secret),
        "Formato da chave TOTP inesperado.",
    );
    const bits = Array.from(secret, (char) =>
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
            .indexOf(char)
            .toString(2)
            .padStart(5, "0"),
    ).join("");
    return Buffer.from(
        bits.match(/.{8}/g).map((byte) => Number.parseInt(byte, 2)),
    );
}

function totp(key, step) {
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(step));
    const mac = createHmac("sha1", key).update(counter).digest();
    const number = mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff;
    return String(number % 1_000_000).padStart(6, "0");
}

async function submit(page, button, action) {
    const endpoint = new URL(`${challenge}/totp/${action}`, page.url());
    const [response] = await Promise.all([
        page.waitForResponse(
            (r) => r.url() === endpoint.href && r.request().method() === "POST",
        ),
        button.click(),
    ]);
    return response;
}

export async function verify(page) {
    const { origin, pathname } = new URL(page.url());
    assert.equal(pathname, challenge);
    const options = await submit(page, setupButton(page), "options");
    assert.equal(options.status(), 200);
    const key = setupKey((await options.json()).uri);
    try {
        const input = page.locator('input[autocomplete="one-time-code"]');
        const confirm = page.getByRole("button", { name: "Confirmar código" });
        await input.waitFor();

        // O servidor aceita um intervalo adjacente. Evitar coincidências inclusive na virada.
        const step = Math.floor(Date.now() / 30_000);
        const valid = new Set(
            [-1, 0, 1, 2].map((offset) => totp(key, step + offset)),
        );
        const invalid = ["123456", "234567", "345678", "456789", "567890"].find(
            (code) => !valid.has(code),
        );
        await fillPrivate(input, invalid);
        const refused = await submit(page, confirm, "verify");
        assert.equal(refused.status(), 422);
        await page
            .getByRole("alert")
            .filter({ hasText: "Código inválido" })
            .waitFor();
        assert.ok(new URL(page.url()).pathname === challenge);

        await fillPrivate(input, totp(key, Math.floor(Date.now() / 30_000)));
        const accepted = await submit(page, confirm, "verify");
        assert.equal(accepted.status(), 200);
        await page.waitForURL(
            (url) => url.origin !== origin || url.pathname !== challenge,
        );
    } finally {
        key.fill(0);
    }
}
