<?php

declare(strict_types=1);

namespace He4rt\Id;

use Firebase\JWT\JWT;
use He4rt\Id\Exceptions\SignInFailed;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Laravel\Socialite\SocialiteManager;
use Laravel\Socialite\Two\AbstractProvider;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User;
use LogicException;

/**
 * Socialite does not cover the nonce, the ID token, Basic credentials or refusals, so this driver does.
 */
final class He4rtProvider extends AbstractProvider
{
    /** @var list<string> */
    protected $scopes = ['openid'];

    protected $scopeSeparator = ' ';

    protected $usesPKCE = true;

    private string $issuer = '';

    public static function fromConfig(SocialiteManager $socialite): self
    {
        $config = Config::array('services.he4rt');

        foreach (['client_id', 'client_secret'] as $key) {
            if (! is_string($config[$key] ?? null) || $config[$key] === '') {
                throw new InvalidArgumentException('Preencha HE4RT_ID_'.strtoupper($key).' no .env com o valor do seu app em He4rt Developers.');
            }
        }

        /** @var self $provider */
        $provider = $socialite->buildProvider(self::class, $config);

        // The manager keeps one driver, so a long process must hand it each new request.
        App::refresh('request', $provider, 'setRequest');

        return $provider->issuedBy(Config::string('services.he4rt.issuer'));
    }

    private function issuedBy(string $issuer): self
    {
        $issuer = rtrim($issuer, '/');
        $host = (string) parse_url($issuer, PHP_URL_HOST);
        $isLocal = in_array($host, ['localhost', '127.0.0.1'], true) || str_ends_with($host, '.test');

        if ($host === '' || (! str_starts_with($issuer, 'https://') && ! $isLocal)) {
            throw new InvalidArgumentException('Use um endereço HTTPS em HE4RT_ID_ISSUER.');
        }

        $this->issuer = $issuer;

        return $this;
    }

    public function setRequest(Request $request): static
    {
        $this->user = null;

        return parent::setRequest($request);
    }

    public function redirect(): RedirectResponse
    {
        $state = $this->getState();
        $verifier = $this->getCodeVerifier();
        $nonce = Str::random(40);
        $maxAge = $this->parameters['max_age'] ?? null;

        $this->attempts()->put($state, [
            'verifier' => $verifier,
            'nonce' => $nonce,
            'maxAge' => is_numeric($maxAge) ? (int) $maxAge : null,
            'expires' => Attempts::expiry(),
        ]);

        return new RedirectResponse($this->getAuthUrl($state).'?'.http_build_query([
            ...$this->parameters,
            'client_id' => $this->clientId,
            'redirect_uri' => $this->redirectUrl,
            'response_type' => 'code',
            'scope' => $this->formatScopes($this->getScopes(), $this->scopeSeparator),
            'state' => $state,
            'nonce' => $nonce,
            'code_challenge' => JWT::urlsafeB64Encode(hash('sha256', $verifier, true)),
            'code_challenge_method' => 'S256',
        ], '', '&', PHP_QUERY_RFC3986));
    }

    public function user(): User
    {
        if ($this->user instanceof User) {
            return $this->user;
        }

        $attempt = $this->attempts()->pull($this->request->string('state')->toString())
            ?? throw new InvalidStateException('A tentativa de login expirou ou já foi usada. Comece de novo.');

        if ($this->request->filled('error')) {
            throw SignInFailed::refused($this->request->string('error')->toString());
        }

        $tokens = $this->exchange($this->request->string('code')->toString(), $attempt['verifier']);
        $subject = new IdTokenVerifier($this->issuer, $this->clientId, fn (): array => $this->fetch($this->http(), '/jwks.json'))
            ->subject($tokens['id_token'], $attempt['nonce'], $attempt['maxAge']);
        $profile = $this->getUserByToken($tokens['access_token']);

        if (($profile['sub'] ?? null) !== $subject) {
            throw SignInFailed::untrusted('sub');
        }

        return $this->userInstance($tokens, $profile);
    }

    public function stateless(): never
    {
        throw new LogicException('O He4rt ID precisa da sessão para proteger o login.');
    }

    public function userFromToken($token): never
    {
        throw new LogicException('Um access token não prova que a pessoa entrou neste app. Use redirect() e user().');
    }

    /** @return list<string> */
    public function getScopes(): array
    {
        return array_values(array_unique(['openid', ...array_filter($this->scopes, is_string(...))]));
    }

    protected function getAuthUrl($state): string
    {
        return $this->issuer.'/authorize';
    }

    protected function getTokenUrl(): string
    {
        return $this->issuer.'/token';
    }

    /** @return array<array-key, mixed> */
    protected function getUserByToken($token): array
    {
        return $this->fetch($this->http()->withToken($token), '/userinfo');
    }

    /** @param array<array-key, mixed> $user */
    protected function mapUserToObject(array $user): User
    {
        return new User()->setRaw($user)->map([
            'id' => $user['sub'] ?? null,
            'name' => $user['name'] ?? null,
            'email' => $user['email'] ?? null,
        ]);
    }

    /** @return array{id_token: string, access_token: string, expires_in: mixed, scope: string} */
    private function exchange(string $code, string $verifier): array
    {
        // Basic credentials are form-encoded first (RFC 6749, section 2.3.1).
        $response = $this->send(fn (): Response => $this->http()
            ->withBasicAuth(urlencode($this->clientId), urlencode($this->clientSecret))
            ->asForm()
            ->post($this->getTokenUrl(), [
                'grant_type' => 'authorization_code',
                'code' => $code,
                'redirect_uri' => $this->redirectUrl,
                'code_verifier' => $verifier,
            ]));

        if ($response->clientError()) {
            $reason = $response->json('error');

            throw SignInFailed::refused(is_string($reason) ? $reason : 'invalid_request');
        }

        $tokens = $response->json();

        if (! $response->successful() || ! is_array($tokens) || ! is_string($tokens['id_token'] ?? null) || ! is_string($tokens['access_token'] ?? null)) {
            throw SignInFailed::unavailable();
        }

        return [
            'id_token' => $tokens['id_token'],
            'access_token' => $tokens['access_token'],
            'expires_in' => $tokens['expires_in'] ?? null,
            'scope' => is_string($tokens['scope'] ?? null) ? $tokens['scope'] : '',
        ];
    }

    /** @return array<array-key, mixed> */
    private function fetch(PendingRequest $http, string $path): array
    {
        $response = $this->send(fn (): Response => $http->get($this->issuer.$path));
        $body = $response->json();

        return $response->successful() && is_array($body) ? $body : throw SignInFailed::unavailable();
    }

    /** @param callable(): Response $request */
    private function send(callable $request): Response
    {
        try {
            return $request();
        } catch (ConnectionException $connectionException) {
            throw SignInFailed::unavailable($connectionException);
        }
    }

    private function http(): PendingRequest
    {
        return Http::withOptions($this->guzzle)->acceptJson()->connectTimeout(5)->timeout(10)->withoutRedirecting();
    }

    private function attempts(): Attempts
    {
        return new Attempts($this->request->session());
    }
}
