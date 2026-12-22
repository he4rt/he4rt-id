import { randomBytes } from 'node:crypto';
import { issuer } from './settings.mjs';

// A new private capability is shared only with the child process on each boot.
export const gatewayToken = randomBytes(32).toString('hex');

export async function registry(resource, body = {}) {
    const response = await fetch('http://127.0.0.1:19440/internal/identity/' + resource, {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'content-type': 'application/json',
            authorization: 'Bearer ' + gatewayToken,
            'x-forwarded-host': new URL(issuer).host,
            'x-forwarded-proto': 'https',
        },
        body: JSON.stringify(body),
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error('Registro indisponível', { cause: response.status });
    return response.json();
}
