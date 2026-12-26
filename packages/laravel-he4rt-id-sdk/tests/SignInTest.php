<?php

declare(strict_types=1);

use Firebase\JWT\JWT;
use He4rt\Id\Exceptions\AccessDenied;
use He4rt\Id\Exceptions\SignInFailed;
use He4rt\Id\He4rtProvider;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User;
use Symfony\Component\HttpFoundation\Response;
use Tests\Issuer;
use Tests\TestCase;

/** @return TestResponse<Response> */
function signIn(Issuer $issuer, string $path = '/login'): TestResponse
{
    $query = test()->start($path);
    $issuer->nonce = $query['nonce'];

    return test()->finish($query);
}

function failsWith(string $reason): Closure
{
    return function (SignInFailed $failure) use ($reason): void {
        expect($failure->reason)->toBe($reason);
    };
}

it('asks only for what the issuer accepts', function (): void {
    $query = $this->start();

    expect($query)->toHaveKeys(['state', 'nonce', 'code_challenge'])->toMatchArray([
        'client_id' => 'app-clube',
        'redirect_uri' => 'https://clube.test/auth/he4rt/callback',
        'response_type' => 'code',
        'scope' => 'openid',
        'code_challenge_method' => 'S256',
    ])->toHaveCount(8);
});

it('keeps openid when the app replaces the scopes', function (): void {
    expect($this->start('/email'))->toMatchArray(['scope' => 'openid email', 'prompt' => 'login']);
});

it('returns the member that the issuer signed for', function (): void {
    $issuer = new Issuer;
    $issuer->profile = ['sub' => 'ana', 'name' => 'Ana', 'email' => 'ana@example.com', 'email_verified' => true];
    $query = $this->start();
    $issuer->nonce = $query['nonce'];

    $this->finish($query)->assertJson([
        'id' => 'ana', 'name' => 'Ana', 'email' => 'ana@example.com', 'token' => 'access',
        'approvedScopes' => ['openid'], 'user' => ['email_verified' => true],
    ]);

    Http::assertSent(function (Request $request) use ($query): bool {
        if (! str_ends_with($request->url(), '/token')) {
            return false;
        }

        $verifier = data_get($request->data(), 'code_verifier');
        assert(is_string($verifier));
        $challenge = rtrim(strtr(base64_encode(hash('sha256', $verifier, true)), '+/', '-_'), '=');

        return $request->hasHeader('Authorization', 'Basic '.base64_encode('app-clube:'.str_repeat('s', 64)))
            && array_keys($request->data()) === ['grant_type', 'code', 'redirect_uri', 'code_verifier']
            && $challenge === $query['code_challenge'];
    });
});

it('reads the answer once even when the app asks for the member twice', function (): void {
    $issuer = new Issuer;
    $query = $this->start();
    $issuer->nonce = $query['nonce'];

    expect($this->get('/twice?code=the-code&state='.$query['state'])->getContent())->toBe('1');
});

it('works in two tabs and spends each attempt once', function (): void {
    $issuer = new Issuer;
    $first = $this->start();
    $this->start();
    $issuer->nonce = $first['nonce'];

    $this->finish($first)->assertJson(['id' => 'ana']);
    $this->finish($first);
})->throws(InvalidStateException::class);

it('refuses an answer that this browser did not ask for', function (): void {
    $this->finish(['state' => 'other']);
})->throws(InvalidStateException::class);

it('refuses an attempt left open for too long', function (): void {
    $query = $this->start();
    $this->travel(31)->minutes();
    $this->finish($query);
})->throws(InvalidStateException::class);

it('separates a refusal of the member from other errors', function (string $error, string $exception): void {
    expect(fn () => $this->finish($this->start(), ['error' => $error]))
        ->toThrow(function (SignInFailed $failure) use ($error, $exception): void {
            expect($failure::class)->toBe($exception)->and($failure->reason)->toBe($error);
        });
    Http::assertNothingSent();
})->with([
    'refusal' => ['access_denied', AccessDenied::class],
    'other error' => ['login_required', SignInFailed::class],
]);

it('refuses a token that does not prove this sign-in', function (array $claims): void {
    expect(fn (): TestResponse => signIn(new Issuer($claims)))
        ->toThrow(failsWith('invalid_token'));
})->with([
    'another issuer' => [['iss' => 'https://id.example']],
    'another app' => [['aud' => 'app-outro']],
    'more than one app' => [['aud' => ['app-clube', 'app-outro']]],
    'another attempt' => [['nonce' => 'other']],
    'no nonce' => [['nonce' => null]],
    'no expiry' => [['exp' => null]],
    'expired' => [['exp' => 1_700_000_000]],
    'no issue time' => [['iat' => null]],
    'no subject' => [['sub' => null]],
    'subject of someone else' => [['sub' => 'bia']],
]);

it('accepts a clock one minute behind and leaves the JWT library as it was', function (): void {
    $issuer = new Issuer(['iat' => now()->addSeconds(50)->timestamp]);

    signIn($issuer)->assertJson(['id' => 'ana']);
    expect(JWT::$leeway)->toBe(0)->and(JWT::$timestamp)->toBeNull();
});

it('confirms a recent authentication when the app asks for one', function (): void {
    $issuer = new Issuer;
    signIn($issuer, '/confirm')->assertJson(['id' => 'ana']);

    $issuer->claims = ['auth_time' => now()->subMinutes(10)->timestamp];
    signIn($issuer, '/confirm');
})->throws(SignInFailed::class, 'auth_time');

it('caches the keys and reads them again after a rotation', function (): void {
    $issuer = new Issuer;
    signIn($issuer);
    signIn($issuer);
    expect($issuer->keyRequests)->toBe(1);

    $issuer->rotate('second');
    signIn($issuer)->assertJson(['id' => 'ana']);
    expect($issuer->keyRequests)->toBe(2);
});

it('refuses a signature from an unknown key', function (): void {
    $issuer = new Issuer;
    signIn($issuer);
    $issuer->rotate('first');
    signIn($issuer);
})->throws(SignInFailed::class, 'token inválido');

it('explains why the exchange failed', function (Closure $answer, string $reason): void {
    expect(fn (): TestResponse => signIn(new Issuer(token: $answer)))
        ->toThrow(failsWith($reason));
})->with([
    'wrong secret' => [fn () => Http::response(['error' => 'invalid_client'], 401), 'invalid_client'],
    'unreadable refusal' => [fn () => Http::response('', 400), 'invalid_request'],
    'server error' => [fn () => Http::response('', 503), 'unavailable'],
    'no ID token' => [fn () => Http::response(['access_token' => 'access']), 'unavailable'],
    'no connection' => [fn (): never => throw new ConnectionException, 'unavailable'],
]);

it('does not keep an unreadable key set', function (): void {
    $issuer = new Issuer;
    $query = $this->start();
    $issuer->nonce = $query['nonce'];
    $issuer->kid = '';
    Cache::put('he4rt-id:keys:'.hash('sha256', Issuer::URL), ['keys' => [['kty' => 'RSA']]], 600);

    expect(fn () => $this->finish($query))->toThrow(failsWith('unavailable'))
        ->and(Cache::has('he4rt-id:keys:'.hash('sha256', Issuer::URL)))->toBeFalse();
});

it('reports a failure to read the keys', function (): void {
    Http::fake([Issuer::URL.'/jwks.json' => Http::response('', 503)]);
    signIn(new Issuer);
})->throws(SignInFailed::class, 'não respondeu');

it('points to the missing setting', function (string $key, ?string $value, string $message): void {
    config(["services.he4rt.{$key}" => $value]);

    expect(fn () => Socialite::driver('he4rt'))->toThrow(InvalidArgumentException::class, $message);
})->with([
    ['client_id', null, 'HE4RT_ID_CLIENT_ID'],
    ['client_secret', '', 'HE4RT_ID_CLIENT_SECRET'],
    ['issuer', 'http://id.example', 'HE4RT_ID_ISSUER'],
    ['issuer', 'id.heartdevs.com', 'HE4RT_ID_ISSUER'],
]);

it('accepts a local issuer without HTTPS', function (string $issuer): void {
    config(['services.he4rt.issuer' => $issuer]);

    expect($this->get('/login')->headers->get('Location'))->toStartWith(rtrim($issuer, '/').'/authorize?');
})->with(['http://localhost:8000', 'http://127.0.0.1:8000/', 'http://id.test']);

it('refuses the Socialite shortcuts that skip the proof of sign-in', function (Closure $shortcut): void {
    $shortcut(TestCase::driver());
})->with([
    'stateless' => [fn (He4rtProvider $driver): never => $driver->stateless()],
    'token from elsewhere' => [fn (He4rtProvider $driver): never => $driver->userFromToken('access')],
])->throws(LogicException::class);

it('works with the Socialite fake', function (): void {
    Socialite::fake('he4rt', new User()->map(['id' => 'ana', 'name' => 'Ana']));

    $this->get('/auth/he4rt/callback')->assertJson(['id' => 'ana', 'name' => 'Ana']);
});
