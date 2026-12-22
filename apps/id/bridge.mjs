import { builtins } from './store.mjs';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { chmodSync, rmSync } from 'node:fs';

export async function listen(path, handle) {
    rmSync(path, { force: true });
    const server = createServer((connection) => {
        connection.on('error', () => {});
        connection.setTimeout(15000, () => connection.destroy());
        let input = '';
        connection.setEncoding('utf8');
        connection.on('data', async (chunk) => {
            input += chunk;
            if (input.length > 8192) return connection.destroy();
            if (!input.includes('\n')) return;
            connection.pause();
            try {
                connection.end(JSON.stringify(await handle(input.trim())));
            } catch {
                connection.end(JSON.stringify({ error: 'Operação indisponível' }));
            }
        });
    });
    server.listen(path);
    await once(server, 'listening');
    chmodSync(path, 0o600);
}

export function issuerAdapter({ op, ring, store, resources }) {
    return async (input) => {
        const { command, expected, ...fields } = JSON.parse(input);
        switch (command) {
            case 'keys':
                return { kid: ring.keys()[0].kid, keys: ring.keys().length, replicas: resources.length };
            case 'rotate':
                if (!expected || ring.keys()[0].kid !== expected) throw Error();
                return ring.rotate();
            case 'directory':
                return {
                    products: builtins,
                    grants: await store.grants(fields.user_id),
                    history: store.history(fields.user_id),
                };
            case 'revoke':
                await store.revoke(fields.user_id, fields.client_id);
                return { ok: true };
            case 'subject':
                return op(command, fields);
            case 'register':
            case 'disable':
                if (!/^app[a-f0-9]{24}$/.test(fields.client_id)) throw Error();
                store.discard(fields.client_id);
                return op(command, fields);
            default:
                throw Error();
        }
    };
}
