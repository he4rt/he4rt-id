import { Agent } from 'undici';
import * as oidc from 'openid-client';
import { createRemoteJWKSet, customFetch, jwtVerify } from 'jose';

// Manter o nome original para TLS mesmo quando o sistema não resolve *.localhost.
export function localTransport(issuer) {
    const dispatcher = new Agent({
        connect: {
            lookup(_host, options, done) {
                if (options.all) done(null, [{ address: '127.0.0.1', family: 4 }]);
                else done(null, '127.0.0.1', 4);
            },
        },
    });
    return (input, options) => {
        if (new URL(input).origin !== issuer) throw new Error('Origem do emissor inválida');
        return fetch(input, { ...options, dispatcher, redirect: 'manual' });
    };
}

export async function discover({ issuer, product, secret, origin }) {
    const transport = localTransport(issuer);
    const internal = ['academy', 'conf', 'developers'].includes(product);
    const config = await oidc.discovery(
        new URL(issuer),
        product,
        { id_token_signed_response_alg: 'RS256', [oidc.clockTolerance]: 5 },
        oidc.ClientSecretBasic(secret),
        { [oidc.customFetch]: transport, timeout: 8 },
    );
    const meta = config.serverMetadata();
    if (meta.issuer !== issuer || !meta.code_challenge_methods_supported?.includes('S256')) {
        throw new Error('Metadados do He4rt ID incompatíveis');
    }
    for (const field of ['authorization_endpoint', 'token_endpoint', 'jwks_uri', 'userinfo_endpoint']) {
        if (new URL(meta[field]).origin !== issuer) throw new Error('Origem do endpoint inválida');
    }
    const keys = createRemoteJWKSet(new URL(meta.jwks_uri), {
        [customFetch]: transport,
        cacheMaxAge: 20_000,
        cooldownDuration: 0,
    });

    async function start(mode, state, nonce, verifier) {
        const params = {
            redirect_uri: origin + '/callback',
            response_type: 'code',
            scope: 'openid',
            state,
            nonce,
            code_challenge_method: 'S256',
            code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
        };
        if (mode === 'fresh') params.max_age = '0';
        else if (mode !== 'standard') params.prompt = mode;
        return oidc.buildAuthorizationUrl(config, params).href;
    }

    async function active({ sub, session }) {
        if (!internal || !sub || typeof session !== 'string' || !/^[0-9a-f-]{36}$/.test(session)) return false;
        const response = await transport(issuer + '/session/check', {
            method: 'POST',
            headers: { authorization: 'Basic ' + Buffer.from(product + ':' + secret).toString('base64') },
            body: new URLSearchParams({ sub, session }),
            signal: AbortSignal.timeout(4000),
        });
        if (response.status !== 200) {
            await response.body?.cancel();
            throw new Error('Verificação de sessão indisponível');
        }
        const status = await response.json();
        if (typeof status?.active !== 'boolean') throw new Error('Resposta de sessão inválida');
        return status.active;
    }

    async function exchange(url, attempt) {
        const tokens = await oidc.authorizationCodeGrant(config, url, {
            expectedState: attempt.state,
            expectedNonce: attempt.nonce,
            pkceCodeVerifier: attempt.verifier,
            idTokenExpected: true,
        });
        // Conferir a assinatura com as chaves obtidas por HTTPS antes de confiar no sujeito.
        const { payload, protectedHeader } = await jwtVerify(tokens.id_token, keys, {
            algorithms: ['RS256'],
            issuer,
            audience: product,
            requiredClaims: ['exp', 'iat', 'iss', 'aud', 'sub', 'nonce'],
            maxTokenAge: '5m',
            clockTolerance: 5,
        });
        const aud = [payload.aud].flat();
        if (
            !protectedHeader.kid ||
            aud.length !== 1 ||
            aud[0] !== product ||
            (payload.azp !== undefined && payload.azp !== product) ||
            typeof payload.sub !== 'string' ||
            !payload.sub ||
            payload.nonce !== attempt.nonce
        ) {
            throw new Error('Identidade inválida');
        }
        if (attempt.mode === 'login' || attempt.mode === 'fresh') {
            if (
                !Number.isSafeInteger(payload.auth_time) ||
                payload.auth_time < attempt.started ||
                payload.auth_time > payload.iat + 5
            ) {
                throw new Error('É preciso confirmar sua identidade novamente');
            }
        }
        const info = await oidc.fetchUserInfo(config, tokens.access_token, payload.sub);
        if (Object.keys(info).length !== 1 || info.sub !== payload.sub) throw new Error('Usuário incorreto');
        if (internal) {
            const identity = { iss: payload.iss, sub: payload.sub, session: tokens.he4rt_session };
            if (!(await active(identity))) throw new Error('Sessão inativa');
            return identity;
        }
        return { iss: payload.iss, sub: payload.sub };
    }
    return { start, exchange, active };
}
