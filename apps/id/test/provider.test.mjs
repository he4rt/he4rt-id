import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRequest } from '../provider.mjs';
import { random, params, InputError } from '../http.mjs';
import { builtins, Store } from '../store.mjs';

const app = builtins[0];
const request = {
    client_id: app.id,
    redirect_uri: app.callback,
    response_type: 'code',
    scope: 'openid',
    code_challenge: random(),
    code_challenge_method: 'S256',
    state: random(),
    nonce: random(),
};
const callback = 'https://clube.example.test/retorno';
function registry(t, op = async () => ({ ok: true })) {
    const store = new Store(op, ':memory:', async () => ({ ok: true }));
    t.after(() => store.db.close());
    return store;
}

await test('Somente o retorno cadastrado pode receber uma resposta', () => {
    assert.equal(parseRequest(request, undefined), 'unsafe');
    assert.equal(parseRequest({ ...request, redirect_uri: callback }, app), 'unsafe');
    assert.throws(() => params(new URLSearchParams('state=a&state=b')), InputError);
});

await test('O perfil exige OpenID, code, S256, nonce e state', () => {
    assert.equal(parseRequest(request, app), null);
    for (const prompt of ['none', 'consent', 'login'])
        assert.equal(parseRequest({ ...request, prompt, max_age: '0' }, app), null);
    for (const data of [
        { code_challenge: undefined },
        { code_challenge_method: 'plain' },
        { nonce: '' },
        { nonce: 'n'.repeat(256) },
        { state: '' },
        { max_age: '-1' },
        { prompt: 'select_account' },
        { unknown: '1' },
    ]) {
        assert.equal(parseRequest({ ...request, ...data }, app), 'invalid_request');
    }
    assert.equal(parseRequest({ ...request, scope: 'openid roles' }, app), 'invalid_scope');
    assert.equal(parseRequest({ ...request, response_type: 'token' }, app), 'unsupported_response_type');
});

await test('Cada tentativa depende do navegador, preserva a conta durante a reautenticação e termina uma vez', async (t) => {
    const store = registry(t);
    const binding = random();
    const first = store.start(request, binding, 7, true);
    const second = store.start(request, random(), null, false);
    assert.equal(await store.attempt(second, binding), null);
    assert.equal((await store.attempt(first, binding)).reauth, 1);
    store.restart(first);
    assert.equal((await store.attempt(first, binding)).reauth, 2);
    assert.equal(store.bind(first, 8), false);
    assert.equal(store.complete(first, 8), false);
    assert.equal(store.complete(first, 7), true);
    assert.equal(store.complete(first, 7), false);
    assert.ok(store.bind(second, 8));
    assert.ok(store.complete(second, 8));
});

await test('Uma tentativa expira após cinco minutos, mesmo já associada à conta', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
    const store = registry(t);
    const binding = random();
    const id = store.start(request, binding, 9, false);
    t.mock.timers.tick(300000);
    assert.equal(await store.attempt(id, binding), null);
    assert.equal(store.complete(id, 9), false);
});

await test('Retirar o acesso invalida tentativas pendentes só para o par conta e cliente', async (t) => {
    const store = registry(t);
    const key = random();
    const first = store.start(request, key, 7, false);
    const second = store.start(request, key, 8, false);
    await store.revoke(7, app.id);
    assert.equal(await store.attempt(first, key), null);
    assert.ok(await store.attempt(second, key));
    assert.ok(store.withdrawn(7, app.id));
    assert.equal(store.withdrawn(8, app.id), false);
    store.allow(7, app.id);
    assert.equal(store.withdrawn(7, app.id), false);
});
