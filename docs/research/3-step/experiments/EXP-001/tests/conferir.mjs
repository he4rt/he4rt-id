// Verificação independente da assinatura e do contrato da fixture. Sem rede.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { verify, createPublicKey } from 'node:crypto';
const [resposta, { keys }] = JSON.parse(readFileSync(0, 'utf8'));
const [header, body, signature] = resposta.id_token.split('.');
const decode = (s) => JSON.parse(Buffer.from(s, 'base64url'));
const { kid, alg } = decode(header);
assert.equal(alg, 'RS256');
assert.equal(kid, 'local');
const key = keys.find((k) => k.kid === kid);
for (const campo of ['d', 'p', 'q', 'dp', 'dq', 'qi', 'oth']) assert(!(campo in key));
assert(
    verify(
        'RSA-SHA256',
        Buffer.from(header + '.' + body),
        createPublicKey({ key, format: 'jwk' }),
        Buffer.from(signature, 'base64url'),
    ),
);
const claims = decode(body);
assert.equal(claims.iss, 'https://id.example');
assert.equal(claims.sub, 'pessoa-teste');
assert.deepEqual([claims.aud].flat(), ['app-a']);
assert.equal(claims.nonce, 'nonce-teste');
assert(claims.exp > Date.now() / 1000);
for (const campo of ['roles', 'permissions', 'email']) assert(!(campo in claims));
assert(resposta.access_token.length > 0);
assert(!('refresh_token' in resposta));
// A ausência no primeiro nível não basta se o emissor também serializa a identidade.
assert(!JSON.stringify(claims).includes('local@example.test'));
for (const item of [claims.identity, claims.identity?.attributes]) {
    for (const campo of ['roles', 'permissions', 'email']) assert(item?.[campo] == null);
}
