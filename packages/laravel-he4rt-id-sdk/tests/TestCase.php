<?php

declare(strict_types=1);

namespace Tests;

use He4rt\Id\He4rtIdServiceProvider;
use He4rt\Id\He4rtProvider;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\SocialiteServiceProvider;
use Orchestra\Testbench\TestCase as Testbench;
use Symfony\Component\HttpFoundation\Response;

abstract class TestCase extends Testbench
{
    public static function driver(): He4rtProvider
    {
        $driver = Socialite::driver('he4rt');
        self::assertInstanceOf(He4rtProvider::class, $driver);

        return $driver;
    }

    /** @return array<array-key, string> The parameters that the issuer receives. */
    public function start(string $path = '/login'): array
    {
        $location = $this->get($path)->assertRedirect()->headers->get('Location');
        parse_str((string) parse_url((string) $location, PHP_URL_QUERY), $query);

        return array_filter($query, is_string(...));
    }

    /**
     * @param  array<array-key, string>  $query
     * @param  array<string, string>  $answer
     * @return TestResponse<Response>
     */
    public function finish(array $query, array $answer = ['code' => 'the-code']): TestResponse
    {
        return $this->get('/auth/he4rt/callback?'.http_build_query(['state' => $query['state'], ...$answer]));
    }

    protected function getPackageProviders($app): array
    {
        return [SocialiteServiceProvider::class, He4rtIdServiceProvider::class];
    }

    protected function defineEnvironment($app): void
    {
        $app->make(Repository::class)->set([
            'app.key' => 'base64:'.base64_encode(str_repeat('k', 32)),
            'app.url' => 'https://clube.test',
            'cache.default' => 'array',
            'session.driver' => 'array',
            'services.he4rt.client_id' => 'app-clube',
            'services.he4rt.client_secret' => str_repeat('s', 64),
        ]);
    }

    protected function defineWebRoutes($router): void
    {
        Route::get('/login', fn () => Socialite::driver('he4rt')->redirect());
        Route::get('/auth/he4rt/callback', fn (): array => (array) Socialite::driver('he4rt')->user());
        Route::get('/twice', fn (): bool => self::driver()->user() === self::driver()->user());
        Route::get('/confirm', fn () => self::driver()->with(['max_age' => 60])->redirect());
        Route::get('/email', fn () => self::driver()->setScopes(['email'])->with(['prompt' => 'login'])->redirect());
    }
}
