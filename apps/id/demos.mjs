// Optional relying parties, isolated from the ID's database and signing processes.
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { home, issuer, origins, cert, key, secret } from './settings.mjs';
import { localTransport } from '../products/oidc.mjs';
import { serve } from './http.mjs';
import { consoleApp } from './developers.mjs';

const base = { PATH: process.env.PATH, NODE_EXTRA_CA_CERTS: process.env.NODE_EXTRA_CA_CERTS };
function abort(name) {
    console.error('Serviço indisponível', name);
    process.exit(1);
}
function launch(name, command, args, options) {
    const child = spawn(command, args, { ...options, stdio: ['ignore', 'inherit', 'inherit'] });
    child.once('exit', () => abort(name));
    child.once('error', () => abort(name));
}
async function waitFor(port, protocol = 'https', host = '127.0.0.1') {
    const origin = protocol + '://' + host + ':' + port;
    const check = localTransport(origin);
    for (let i = 0; i < 100; i++) {
        try {
            const r = await check(origin + (protocol === 'https' ? '/health' : '/up'), {
                signal: AbortSignal.timeout(1000),
            });
            await r.body?.cancel();
            if (r.ok) return;
        } catch {}
        await sleep(100);
    }
    abort(host);
}
async function product(id, other) {
    const origin = origins[id];
    const { port, hostname } = new URL(origin);
    launch(id, process.execPath, [resolve('apps/products/server.mjs')], {
        env: {
            ...base,
            PORT: port,
            ORIGIN: origin,
            PRODUCT: id,
            ISSUER: issuer,
            OTHER_ORIGIN: origins[other],
            TLS_CERT: cert,
            TLS_KEY: key,
            CLIENT_SECRET: secret(id),
            DATA_DIR: join(home, 'products', id),
        },
    });
    await waitFor(port, 'https', hostname);
}
await waitFor(19443, 'https', 'id.he4rt.localhost');
await serve(origins.developers, consoleApp());
await Promise.all([product('academy', 'conf'), product('conf', 'academy')]);
