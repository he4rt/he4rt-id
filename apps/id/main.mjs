import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { rmSync, chmodSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { home, issuer, origins, cert, key, secret, passwordOnly } from './settings.mjs';
import { localTransport } from '../products/oidc.mjs';
import { serve } from './http.mjs';
import { Store } from './store.mjs';
import { worker, required } from './workers.mjs';
import { keyRing } from './keys.mjs';
import { provider } from './provider.mjs';
import { consoleApp } from './developers.mjs';

process.umask(0o077);
const address = process.argv[2];
if (!/^127\.0\.0\.1:\d+$/.test(address)) throw Error('Banco deve ser local');
const database = 'postgres://postgres:' + secret('db') + '@' + address + '/he4rt_id?sslmode=disable';
const socket = join(home, 'control.sock');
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
async function accounts() {
    const bin = join(home, 'bin/accounts');
    const options = {
        cwd: join(home, 'host'),
        env: {
            ...base,
            DB_CONNECTION: 'postgres',
            DATABASE_URL: database,
            APP_NAME: 'He4rt ID',
            HE4RT_ID: 'true',
            HE4RT_ID_LOCAL_PASSWORD_ONLY: String(passwordOnly),
            APP_URL: issuer,
            APP_KEY: 'base64:' + Buffer.from(secret('app'), 'hex').toString('base64'),
            SERVER_HOST: '127.0.0.1',
            SERVER_PORT: '19440',
            APP_ENV: 'local',
            APP_DEBUG: 'false',
            SESSION_DRIVER: 'database',
            SESSION_ENCRYPT: 'true',
            SESSION_LIFETIME: '120',
            SESSION_SECURE_COOKIE: 'true',
            CACHE_STORE: 'database',
            FEATURE_STORE: 'database',
            QUEUE_CONNECTION: 'database',
            MAIL_MAILER: 'log',
            INERTIA_SSR: 'false',
            OTEL_SDK_DISABLED: 'true',
        },
    };
    execFileSync(bin, ['migrate'], { ...options, stdio: ['ignore', 'inherit', 'inherit'] });
    launch('accounts', bin, [], options);
    await waitFor(19440, 'http');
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
await accounts();
const op = worker('issuer', database, abort);
await required(op('init'));
const store = new Store(op);
await store.ready();
const resources = [worker('userinfo', database, abort), worker('userinfo', database, abort)];
const ring = await keyRing(op, resources);
const metadata = await required(op('discovery'));
await serve(issuer, provider({ op, store, resources, ring, metadata }));
await ring.refresh();
await serve(origins.developers, consoleApp(store));
await Promise.all([product('academy', 'conf'), product('conf', 'academy')]);
const actions = {
    status: async () => ({ issuer, ...origins, passwordOnly, kid: ring.keys()[0].kid }),
    rotate: () => ring.rotate(),
    pending: () => store.pending(),
    approve: async (id) => ({ approved: store.approve(id) }),
};
rmSync(socket, { force: true });
const admin = createServer((connection) => {
    connection.on('error', () => {});
    connection.setTimeout(30000, () => connection.destroy());
    connection.once('data', async (data) => {
        const [action, id] = data.toString().trim().split(' ');
        try {
            if (!Object.hasOwn(actions, action)) throw Error();
            connection.end(JSON.stringify(await actions[action](id)));
        } catch {
            connection.end(JSON.stringify({ error: 'Operação indisponível' }));
        }
    });
});
admin.listen(socket, () => chmodSync(socket, 0o600));
console.log('He4rt ID disponível', issuer);
