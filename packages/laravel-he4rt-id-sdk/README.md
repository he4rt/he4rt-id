# He4rt ID para Laravel

Coloque o login da He4rt no seu app Laravel. A senha fica com a He4rt, e você recebe a identidade da pessoa pelo [Socialite](https://laravel.com/docs/socialite).

> Pacote em desenvolvimento. A primeira versão ainda não foi publicada no Packagist.

Requer PHP 8.4 e Laravel 13.

## Instale

```bash
composer require he4rt/laravel-he4rt-id-sdk
```

## Cadastre seu app

1. Abra [He4rt Developers](https://id.heartdevs.com/app/developers) e escolha **Nova aplicação**.
2. Mantenha o ambiente **Teste**. Ele é um sandbox: funciona na hora, sem aprovação, e avisa quem entra de que o app está em teste.
3. Informe a URL de retorno. Ela é o `APP_URL` do seu projeto seguido de `/auth/he4rt/callback`, por exemplo `http://localhost:8000/auth/he4rt/callback`.
4. Copie as credenciais para o `.env`. O segredo aparece uma única vez.

```dotenv
HE4RT_ID_CLIENT_ID=
HE4RT_ID_CLIENT_SECRET=
```

Você não precisa editar `config/services.php`. Se a sua rota de retorno for outra, informe o caminho em `HE4RT_ID_REDIRECT_URI`.

## Guarde a identidade

Cada pessoa tem um identificador que nunca muda. Crie uma coluna para ele.

```php
Schema::table('users', function (Blueprint $table) {
    $table->string('he4rt_id')->nullable()->unique();
});
```

## Adicione as rotas

```php
use He4rt\Id\Exceptions\SignInFailed;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;

Route::get('/login', fn () => Socialite::driver('he4rt')->redirect())->name('login');

Route::get('/auth/he4rt/callback', function () {
    try {
        $member = Socialite::driver('he4rt')->user();
    } catch (SignInFailed|InvalidStateException $exception) {
        report($exception);

        return redirect('/')->with('status', 'Não foi possível entrar. Tente de novo.');
    }

    $user = User::firstWhere('he4rt_id', $member->getId());

    if ($user === null) {
        session(['he4rt_id' => $member->getId()]);

        return redirect('/boas-vindas');
    }

    Auth::login($user);
    session()->regenerate();

    return redirect()->intended('/dashboard');
});
```

Em `/boas-vindas`, peça o que falta para criar a conta, como um apelido.

Para receber o nome e o e-mail, peça os scopes `profile` e `email`. A pessoa vê o pedido antes de permitir. No retorno, leia `$member->getName()` e `$member->getEmail()`. O e-mail pode vir `null`: o ID só envia um endereço confirmado, e um app de teste recebe apenas o e-mail de quem o criou.

```php
Route::get('/login', fn () => Socialite::driver('he4rt')->scopes(['profile', 'email'])->redirect())->name('login');
```

No botão de entrada, use um link comum. O `<Link>` do Inertia não consegue sair do seu site.

```html
<a href="/login">Entrar com He4rt ID</a>
```

## Trate os erros

| Exceção | O que aconteceu |
| --- | --- |
| `AccessDenied` | A pessoa escolheu **Recusar**. É filha de `SignInFailed`. |
| `SignInFailed` | O ID recusou o pedido, não respondeu ou devolveu um token inválido. Veja `$exception->reason`. |
| `InvalidStateException` | A tentativa expirou, já foi usada ou começou em outro navegador. |

Se o navegador parar em uma página de erro 400 do He4rt ID, a URL de retorno enviada é diferente da cadastrada. Confira `APP_URL`, a porta e o caminho. `localhost` e `127.0.0.1` são endereços diferentes.

## Teste

Use o `fake` do próprio Socialite. Nenhuma requisição sai do seu projeto.

```php
use Laravel\Socialite\Two\User as Member;

Socialite::fake('he4rt', (new Member)->map(['id' => 'ana']));

$this->get('/auth/he4rt/callback')->assertRedirect('/dashboard');
```

## O que o pacote confere por você

O driver usa PKCE e `nonce` em cada tentativa, valida a assinatura e os campos do ID token e aceita cada retorno uma única vez. Os métodos `stateless()` e `userFromToken()` ficam bloqueados, porque pulam essas verificações.

Quem entra pelo He4rt ID deve ser reconhecido pelo `he4rt_id`, nunca pelo e-mail. A sessão e as permissões continuam sendo do seu app.

## Contribua

```bash
composer install
composer lint
composer test
```

O pacote é desenvolvido no repositório do He4rt ID e distribuído sob a [licença MIT](LICENSE.md). A estrutura partiu do [skeleton-php](https://github.com/nunomaduro/skeleton-php), do Nuno Maduro.
