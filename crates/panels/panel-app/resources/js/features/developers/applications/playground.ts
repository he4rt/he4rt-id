import type { Application } from './types';
import { urls } from './urls';

function base64Url(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replaceAll('=', '');
}

function randomValue() {
    return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function authorizationRequest(issuer: string, app: Application) {
    const verifier = randomValue();
    const nonce = randomValue();
    const state = randomValue();
    const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const params = new URLSearchParams({
        client_id: app.clientId,
        redirect_uri: app.callback,
        response_type: 'code',
        scope: 'openid',
        code_challenge_method: 'S256',
        code_challenge: base64Url(new Uint8Array(challenge)),
        state,
        nonce,
    });
    return { verifier, state, nonce, url: urls.authorization(issuer, params) };
}
