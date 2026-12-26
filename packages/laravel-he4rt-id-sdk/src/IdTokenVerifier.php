<?php

declare(strict_types=1);

namespace He4rt\Id;

use Closure;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use He4rt\Id\Exceptions\SignInFailed;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Date;
use stdClass;
use Throwable;

final readonly class IdTokenVerifier
{
    private const int LEEWAY = 60;

    private const int KEYS_SECONDS = 600;

    /** @param Closure(): array<array-key, mixed> $fetchKeys */
    public function __construct(private string $issuer, private string $clientId, private Closure $fetchKeys) {}

    /** The subject of a token that the issuer signed for this client and this attempt. */
    public function subject(string $token, string $nonce, ?int $maxAge = null): string
    {
        $claims = $this->decode($token);
        $now = Date::now()->getTimestamp();
        $subject = $claims->sub ?? null;
        $authTime = $claims->auth_time ?? null;

        $checks = [
            'iss' => ($claims->iss ?? null) === $this->issuer,
            'aud' => in_array($claims->aud ?? null, [$this->clientId, [$this->clientId]], true),
            'exp' => is_int($claims->exp ?? null),
            'iat' => is_int($claims->iat ?? null),
            'nonce' => is_string($claims->nonce ?? null) && hash_equals($nonce, $claims->nonce),
            'auth_time' => $maxAge === null || (is_int($authTime) && $authTime >= $now - $maxAge - self::LEEWAY),
        ];

        foreach ($checks as $claim => $valid) {
            if (! $valid) {
                throw SignInFailed::untrusted($claim);
            }
        }

        return is_string($subject) && $subject !== '' ? $subject : throw SignInFailed::untrusted('sub');
    }

    private function decode(string $token): stdClass
    {
        $keys = $this->keysFor($token);
        [$leeway, $timestamp] = [JWT::$leeway, JWT::$timestamp];

        try {
            JWT::$leeway = self::LEEWAY;
            JWT::$timestamp = Date::now()->getTimestamp();

            return JWT::decode($token, $keys);
        } catch (Throwable $throwable) {
            throw SignInFailed::untrusted('assinatura ou validade', $throwable);
        } finally {
            [JWT::$leeway, JWT::$timestamp] = [$leeway, $timestamp];
        }
    }

    /** @return array<string, Key> */
    private function keysFor(string $token): array
    {
        $header = json_decode(JWT::urlsafeB64Decode(explode('.', $token)[0]), true);
        $kid = is_array($header) && is_string($header['kid'] ?? null) ? $header['kid'] : '';
        $keys = $this->keys();

        // The issuer signs with a new key right after a rotation.
        return isset($keys[$kid]) ? $keys : $this->keys(fresh: true);
    }

    /** @return array<string, Key> */
    private function keys(bool $fresh = false): array
    {
        $cached = 'he4rt-id:keys:'.hash('sha256', $this->issuer);

        if ($fresh) {
            Cache::forget($cached);
        }

        try {
            $set = Cache::remember($cached, self::KEYS_SECONDS, $this->fetchKeys);
            $keys = JWK::parseKeySet($set, 'RS256');

            return array_filter($keys, static fn (Key $key): bool => $key->getAlgorithm() === 'RS256');
        } catch (SignInFailed $exception) {
            throw $exception;
        } catch (Throwable $exception) {
            Cache::forget($cached);

            throw SignInFailed::unavailable($exception);
        }
    }
}
