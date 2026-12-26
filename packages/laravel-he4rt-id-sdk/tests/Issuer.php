<?php

declare(strict_types=1);

namespace Tests;

use Closure;
use Firebase\JWT\JWT;
use GuzzleHttp\Promise\PromiseInterface;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use OpenSSLAsymmetricKey;
use RuntimeException;

/** An issuer that signs real tokens with its own key. */
final class Issuer
{
    public const string URL = 'https://id.heartdevs.com';

    /** @var array<string, mixed> */
    public array $profile = ['sub' => 'ana'];

    public string $nonce = '';

    public string $kid;

    public int $keyRequests = 0;

    private OpenSSLAsymmetricKey $key;

    /** @param array<array-key, mixed> $claims */
    public function __construct(public array $claims = [], private readonly ?Closure $token = null)
    {
        $this->rotate('first');
        Http::preventStrayRequests();
        Http::fake([
            self::URL.'/token' => fn (Request $request) => $this->token instanceof Closure ? ($this->token)($request) : $this->tokens(),
            self::URL.'/jwks.json' => function () {
                $this->keyRequests++;

                return Http::response(['keys' => [$this->publicKey()]]);
            },
            self::URL.'/userinfo' => fn () => Http::response($this->profile),
        ]);
    }

    public function rotate(string $kid): void
    {
        $this->kid = $kid;
        $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        $this->key = $key ?: throw new RuntimeException('OpenSSL could not create a key.');
    }

    private function tokens(): PromiseInterface
    {
        $claims = array_filter([
            'iss' => self::URL, 'aud' => 'app-clube', 'sub' => 'ana', 'nonce' => $this->nonce,
            'iat' => now()->timestamp, 'exp' => now()->addMinutes(5)->timestamp, 'auth_time' => now()->timestamp,
            ...$this->claims,
        ], fn (mixed $value): bool => $value !== null);

        return Http::response([
            'access_token' => 'access', 'token_type' => 'Bearer', 'expires_in' => 300, 'scope' => 'openid',
            'id_token' => JWT::encode($claims, $this->key, 'RS256', $this->kid),
        ]);
    }

    /** @return array<string, string> */
    private function publicKey(): array
    {
        $details = openssl_pkey_get_details($this->key);
        /** @var array{n: string, e: string} $rsa */
        $rsa = $details === false ? throw new RuntimeException('OpenSSL could not read the key.') : $details['rsa'];

        return [
            'kty' => 'RSA', 'use' => 'sig', 'alg' => 'RS256', 'kid' => $this->kid,
            'n' => JWT::urlsafeB64Encode($rsa['n']), 'e' => JWT::urlsafeB64Encode($rsa['e']),
        ];
    }
}
