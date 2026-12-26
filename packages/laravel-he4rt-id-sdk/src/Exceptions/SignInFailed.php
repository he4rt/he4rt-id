<?php

declare(strict_types=1);

namespace He4rt\Id\Exceptions;

use RuntimeException;
use Throwable;

class SignInFailed extends RuntimeException
{
    final public function __construct(public readonly string $reason, string $message, ?Throwable $previous = null)
    {
        parent::__construct($message, previous: $previous);
    }

    public static function refused(string $reason): self
    {
        return $reason === 'access_denied'
            ? new AccessDenied($reason, 'A pessoa recusou o acesso ao app.')
            : new self($reason, 'O He4rt ID recusou o pedido de login: '.$reason.'.');
    }

    public static function unavailable(?Throwable $previous = null): self
    {
        return new self('unavailable', 'O He4rt ID não respondeu como esperado.', $previous);
    }

    public static function untrusted(string $claim, ?Throwable $previous = null): self
    {
        return new self('invalid_token', 'O He4rt ID devolveu um token inválido: '.$claim.'.', $previous);
    }
}
