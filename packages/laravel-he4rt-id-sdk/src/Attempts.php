<?php

declare(strict_types=1);

namespace He4rt\Id;

use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Facades\Date;

/**
 * Sign-ins that wait for an answer. Each browser tab has its own, and each answer spends one.
 *
 * @phpstan-type Attempt array{verifier: string, nonce: string, maxAge: int|null, expires: int}
 */
final readonly class Attempts
{
    private const string KEY = 'he4rt_id.attempts';

    private const int LIMIT = 5;

    private const int SECONDS = 1800;

    public function __construct(private Session $session) {}

    /** @param Attempt $attempt */
    public function put(string $state, array $attempt): void
    {
        $this->session->put(self::KEY, array_slice([...$this->all(), $state => $attempt], -self::LIMIT, preserve_keys: true));
    }

    /** @return Attempt|null */
    public function pull(string $state): ?array
    {
        $attempts = $this->all();
        $attempt = $attempts[$state] ?? null;
        unset($attempts[$state]);
        $this->session->put(self::KEY, $attempts);

        return $attempt;
    }

    public static function expiry(): int
    {
        return Date::now()->getTimestamp() + self::SECONDS;
    }

    /** @return array<string, Attempt> */
    private function all(): array
    {
        /** @var array<string, Attempt> $attempts */
        $attempts = $this->session->get(self::KEY, []);

        return array_filter($attempts, static fn (array $attempt): bool => $attempt['expires'] > Date::now()->getTimestamp());
    }
}
