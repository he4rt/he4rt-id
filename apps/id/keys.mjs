import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { existsSync, writeFileSync, readFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { home } from './settings.mjs';
import { required } from './workers.mjs';
const file = join(home, 'signing.json');
function generate() {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 });
    const kid = randomUUID();
    return {
        kid,
        pem: privateKey.export({ format: 'pem', type: 'pkcs8' }),
        jwk: { ...publicKey.export({ format: 'jwk' }), kid, alg: 'RS256', use: 'sig' },
    };
}
function save(state) {
    writeFileSync(file + '.next', JSON.stringify(state), { mode: 0o600 });
    renameSync(file + '.next', file);
}
export async function keyRing(op, resources) {
    let state = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { active: generate(), retired: [] };
    let staged,
        rotating = false;
    const keys = () => [
        state.active.jwk,
        ...state.retired.filter((k) => k.until > Date.now()).map((k) => k.jwk),
        ...(staged ? [staged.jwk] : []),
    ];
    async function activate({ kid, pem, jwk }) {
        const published = await required(op('activate', { kid, pem }));
        if (published.n !== jwk.n || published.e !== jwk.e || published.kid !== kid) throw Error('chave inconsistente');
    }
    async function refresh() {
        for (const r of resources) {
            const { kids } = await required(r('refresh'));
            if (!keys().every((jwk) => kids.includes(jwk.kid))) throw Error('propagação incompleta');
        }
    }
    await activate(state.active);
    save(state);
    return {
        keys,
        refresh,
        async rotate() {
            if (rotating) throw Error('rotação em curso');
            rotating = true;
            try {
                staged = generate();
                await refresh();
                const next = {
                    active: staged,
                    retired: [
                        ...state.retired.filter((k) => k.until > Date.now()),
                        { jwk: state.active.jwk, until: Date.now() + 900000 },
                    ],
                };
                // Persistir antes de começar a assinar. A geração anterior segue publicada.
                save(next);
                await activate(staged);
                state = next;
                return { kid: state.active.kid, replicas: resources.length, keys: keys().length - 1 };
            } finally {
                rotating = false;
                staged = undefined;
            }
        },
    };
}
