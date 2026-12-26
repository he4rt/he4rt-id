<?php

declare(strict_types=1);

use He4rt\Id\Exceptions\AccessDenied;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Route;
use Laravel\Socialite\Facades\Socialite;

Route::get('/', fn (): string => '<p>'.e(session('member') ?? session('status') ?? 'Ninguém entrou.').'</p><a href="/login">Entrar com He4rt ID</a>');

Route::get('/login', fn () => Socialite::driver('he4rt')->redirect());

Route::get('/auth/he4rt/callback', function (): RedirectResponse {
    try {
        session()->put('member', Socialite::driver('he4rt')->user()->getId());
    } catch (AccessDenied) {
        return redirect('/')->with('status', 'Você recusou o acesso.');
    }

    return redirect('/');
});
