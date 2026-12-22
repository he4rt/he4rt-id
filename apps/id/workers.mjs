import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { home, issuer } from './settings.mjs';

// Um pedido por linha, respostas em ordem. Uma falha encerra a instância inteira.
export function worker(name, database, abort) {
    const env = { DATABASE_URL: database, ISSUER: issuer, HE4RT_ID_REGISTRY: 'true' };
    if (name === 'userinfo')
        Object.assign(env, { JWKS_URL: issuer + '/jwks.json', TLS_CA: process.env.NODE_EXTRA_CA_CERTS });
    const proc = spawn(join(home, 'bin', name), [], { env, stdio: ['pipe', 'pipe', 'inherit'] });
    const pending = [];
    let closed = false;
    function fail() {
        if (closed) return;
        closed = true;
        for (const item of pending.splice(0)) {
            clearTimeout(item.timer);
            item.reject(Error(name));
        }
        abort(name);
    }
    proc.once('error', fail);
    proc.once('exit', fail);
    proc.stdin.on('error', fail);
    createInterface({ input: proc.stdout }).on('line', (line) => {
        if (closed) return;
        try {
            const data = JSON.parse(line);
            const item = pending.shift();
            clearTimeout(item.timer);
            item.resolve(data);
        } catch {
            fail();
        }
    });
    return (cmd, fields = {}) =>
        new Promise((resolve, reject) => {
            if (closed || pending.length >= 64) return reject(Error('indisponível'));
            pending.push({ resolve, reject, timer: setTimeout(fail, 30000) });
            proc.stdin.write(JSON.stringify({ cmd, ...fields }) + '\n');
        });
}
export async function required(response) {
    const result = await response;
    if (result.error) throw Error(result.error);
    return result;
}
