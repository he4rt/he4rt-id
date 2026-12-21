import test from 'node:test';
import assert from 'node:assert/strict';
import { callbackAllowed } from '../developers.mjs';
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
    const store = new Store(op, ':memory:');
    t.after(() => store.db.close());
    return store;
}

await test('Somente o retorno cadastrado pode receber uma resposta', () => {
    assert.equal(parseRequest(request, undefined), 'unsafe');
    assert.equal(parseRequest({ ...request, redirect_uri: callback }, app), 'unsafe');
    assert.throws(() => params(new URLSearchParams('state=a&state=b')), InputError);
    assert.ok(callbackAllowed(callback));
    for (const url of [
        app.callback,
        callback + '?a=1',
        callback + '#',
        callback.replace('https', 'http'),
        callback.replace('//', '//a@'),
        callback + '/../b',
    ]) {
        assert.equal(callbackAllowed(url), false);
    }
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

await test('Cada tentativa depende do navegador, preserva a conta durante a reautenticação e termina uma vez', (t) => {
    const store = registry(t);
    const binding = random();
    const first = store.start(request, binding, 7, true);
    const second = store.start(request, random(), null, false);
    assert.equal(store.attempt(second, binding), null);
    assert.equal(store.attempt(first, binding).reauth, 1);
    store.restart(first);
    assert.equal(store.attempt(first, binding).reauth, 2);
    assert.equal(store.bind(first, 8), false);
    assert.equal(store.complete(first, 8), false);
    assert.equal(store.complete(first, 7), true);
    assert.equal(store.complete(first, 7), false);
    assert.ok(store.bind(second, 8));
    assert.ok(store.complete(second, 8));
});

await test('Uma tentativa expira após cinco minutos, mesmo já associada à conta', (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
    const store = registry(t);
    const binding = random();
    const id = store.start(request, binding, 9, false);
    t.mock.timers.tick(300000);
    assert.equal(store.attempt(id, binding), null);
    assert.equal(store.complete(id, 9), false);
});

await test('O operador só aprova um registro concluído e só o publicador pode alterá-lo', async (t) => {
    const store = registry(t);
    const pending = store.create('owner', 'Clube', callback);
    const [{ id }] = store.list('owner');
    assert.equal(store.approve(id), false);
    const initial = await pending;
    assert.equal(store.pending()[0].owner, 'owner');
    assert.equal(store.lookup(id), undefined);
    assert.ok(store.approve(id));
    assert.equal(store.lookup(id).callback, callback);
    assert.equal(await store.change('other', id, 'rotate'), null);
    const rotation = store.change('owner', id, 'rotate');
    assert.equal(await store.change('owner', id, 'disable'), null);
    assert.notEqual(initial.token, (await rotation).token);
    await store.change('owner', id, 'disable');
    assert.equal(store.lookup(id), undefined);
    assert.equal(store.approve(id), false);
    assert.equal(await store.change('owner', id, 'rotate'), null);
});

await test('Desativação interrompida impede novos pedidos e é concluída ao reiniciar', async (t) => {
    let stops = 0;
    const store = registry(t, async (cmd) =>
        cmd === 'disable' && ++stops === 1 ? { error: 'offline' } : { ok: true },
    );
    const { id } = await store.create('owner', 'Clube', callback);
    store.approve(id);
    await assert.rejects(store.change('owner', id, 'disable'), /offline/);
    assert.equal(store.lookup(id), undefined);
    await store.reconcile();
    await store.reconcile();
    assert.equal(store.list('owner')[0].status, 'disabled');
    assert.equal(stops, 2);
});

await test('Retirar o acesso invalida tentativas pendentes só para o par conta e cliente', async (t) => {
    const store = registry(t);
    const key = random();
    const first = store.start(request, key, 7, false);
    const second = store.start(request, key, 8, false);
    await store.revoke(7, app.id);
    assert.equal(store.attempt(first, key), null);
    assert.ok(store.attempt(second, key));
    assert.ok(store.withdrawn(7, app.id));
    assert.equal(store.withdrawn(8, app.id), false);
    store.allow(7, app.id);
    assert.equal(store.withdrawn(7, app.id), false);
});
