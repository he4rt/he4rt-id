import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';

import { checkGuide } from './docs.mjs';

export async function connectAgent(page, issuer) {
    await page.goto(issuer + '/app');
    const invitation = page.getByRole('heading', { name: 'Conecte seu agente via MCP' });
    const guideLink = page.getByRole('link', { name: 'Ver guia do MCP' });
    await invitation.waitFor();
    await checkGuide(page, '/docs/api/mcp#conecte-o-codex');

    const resource = issuer + '/mcp';
    const callback = 'http://127.0.0.1:31812/callback';
    await page.route(callback + '**', (route) => route.fulfill({ body: 'Retorno do agente' }));
    const metadata = await (await page.request.get(issuer + '/.well-known/oauth-protected-resource/mcp')).json();
    assert.equal(metadata.resource, resource);
    const auth = await (
        await page.request.get(
            issuer + '/.well-known/oauth-authorization-server' + new URL(metadata.authorization_servers[0]).pathname,
        )
    ).json();
    const registration = await page.request.post(auth.registration_endpoint, {
        data: { client_name: 'Editor de projetos', redirect_uris: [callback], token_endpoint_auth_method: 'none' },
    });
    assert.equal(registration.status(), 201);
    const { client_id } = await registration.json();
    const verifier = randomBytes(32).toString('base64url');
    const url = new URL(auth.authorization_endpoint);
    url.search = new URLSearchParams({
        client_id,
        redirect_uri: callback,
        scope: 'mcp',
        resource,
        response_type: 'code',
        code_challenge_method: 'S256',
        code_challenge: createHash('sha256').update(verifier).digest('base64url'),
        state: 'test',
    }).toString();
    await page.goto(url.href);
    await page.getByRole('heading', { name: 'Conectar agente?' }).waitFor();
    const editing = page.getByRole('checkbox', { name: /Editar e publicar/ });
    assert.equal(await editing.isChecked(), false);
    await page.getByText('Editar e publicar as páginas dos meus apps').click();
    await page.getByRole('button', { name: 'Conectar agente', exact: true }).click();
    await page.waitForURL((url) => url.href.startsWith(callback));
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get('state'), 'test');
    const answer = await page.request.post(auth.token_endpoint, {
        form: {
            client_id,
            redirect_uri: callback,
            grant_type: 'authorization_code',
            resource,
            code: params.get('code'),
            code_verifier: verifier,
        },
    });
    assert.equal(answer.status(), 200);
    const { access_token } = await answer.json();
    const rpc = (method, params) =>
        page.request.post(resource, {
            headers: {
                authorization: 'Bearer ' + access_token,
                accept: 'application/json, text/event-stream',
                'mcp-protocol-version': '2025-11-25',
            },
            data: { jsonrpc: '2.0', id: 1, method, params },
        });
    const init = await rpc('initialize', {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'editor', version: '1' },
    });
    assert.equal((await init.json()).result.serverInfo.name, 'he4rt-id');
    const resources = await rpc('resources/list', {});
    const catalog = (await resources.json()).result.resources;
    for (const path of ['/docs/api/mcp.md', '/docs/integracoes/laravel.md']) {
        const uri = issuer + path;
        assert.ok(catalog.some((item) => item.uri === uri));
        const guide = await rpc('resources/read', { uri });
        const [article] = (await guide.json()).result.contents;
        assert.equal(article.mimeType, 'text/markdown');
        assert.equal(article.text, await (await page.request.get(uri)).text());
    }
    const unknown = await rpc('resources/read', { uri: issuer + '/app' });
    assert.equal((await unknown.json()).error.code, -32002);
    const list = await rpc('tools/list', {});
    const names = (await list.json()).result.tools.map((tool) => tool.name);
    assert.ok(names.includes('update_application_profile'));
    assert.ok(!names.includes('revoke_connection'));
    const draft = await rpc('tools/call', {
        name: 'prepare_application',
        arguments: { name: 'Clube de projetos', environment: 'sandbox', callback: 'http://localhost:8000/' },
    });
    await page.goto((await draft.json()).result.structuredContent.registration_url);
    await checkGuide(page, '/docs/api/mcp#experimente-uma-tarefa');
    assert.equal(await page.locator('input[name=name]').inputValue(), 'Clube de projetos');
    assert.equal(await page.locator('input[name=callback]').inputValue(), 'http://localhost:8000/');
    await page.goto(issuer + '/app');
    await page.getByRole('heading', { name: 'Agentes conectados' }).waitFor();
    assert.equal(await invitation.count(), 0);
    assert.equal(await guideLink.getAttribute('href'), '/docs/api/mcp#conecte-o-codex');
    await page.getByRole('button', { name: 'Desconectar agente' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Desconectar', exact: true }).click();
    await invitation.waitFor();
    assert.equal((await rpc('tools/list', {})).status(), 401);
}
