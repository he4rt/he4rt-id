<?php

declare(strict_types=1);

namespace He4rt\Id;

use Illuminate\Support\ServiceProvider;
use Laravel\Socialite\Contracts\Factory;
use Laravel\Socialite\SocialiteManager;

final class He4rtIdServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/services.php', 'services');

        // The manager rebinds this closure to itself.
        $this->callAfterResolving(Factory::class, static function (SocialiteManager $socialite): void {
            $socialite->extend('he4rt', fn (): He4rtProvider => He4rtProvider::fromConfig($socialite));
        });
    }
}
