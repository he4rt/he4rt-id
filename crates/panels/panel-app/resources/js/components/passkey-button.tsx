import { useFormContext } from '@inertiajs/react';
import {
    browserSupportsWebAuthn,
    startAuthentication,
    startRegistration,
    WebAuthnAbortService,
    type PublicKeyCredentialCreationOptionsJSON,
    type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import { KeyRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { Spinner } from '@/components/ui/spinner';
import { finishVerification, postVerification, verificationError } from '../lib/verification';

type PasskeyOptions =
    | { mode: 'register'; publicKey: PublicKeyCredentialCreationOptionsJSON }
    | { mode: 'authenticate'; publicKey: PublicKeyCredentialRequestOptionsJSON };

type PasskeyButtonProps = {
    mode: 'login' | 'register' | 'authenticate';
    optionsUrl: string;
    verifyUrl: string;
    remember?: boolean;
    secondary?: boolean;
    disabled?: boolean;
    pending: boolean;
    onPendingChange: (pending: boolean) => void;
    onVerified: (recoveryCodes: string[] | null) => void;
};

const labels = {
    login: 'Entrar com chave de acesso',
    register: 'Cadastrar chave de acesso',
    authenticate: 'Usar chave de acesso',
};

function passkeyError(error: unknown) {
    if (error instanceof Error) {
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') {
            return 'A verificação foi cancelada ou expirou. Tente novamente.';
        }
        if (error.name === 'InvalidStateError') return 'Essa chave já foi cadastrada. Use outra chave.';
    }
    return verificationError(error, 'Não foi possível confirmar a chave de acesso. Tente novamente.');
}

export function PasskeyButton({
    mode,
    optionsUrl,
    verifyUrl,
    remember = false,
    secondary,
    disabled,
    pending,
    onPendingChange,
    onVerified,
}: PasskeyButtonProps) {
    const form = useFormContext<{ email: string }>();
    const request = useRef<AbortController | null>(null);
    const [error, setError] = useState('');

    useEffect(
        () => () => {
            if (request.current) {
                request.current.abort();
                WebAuthnAbortService.cancelCeremony();
            }
        },
        [],
    );

    async function verify() {
        if (request.current || form?.processing || disabled) return;
        setError('');
        const email = mode === 'login' ? form?.getData().email.trim() : undefined;
        if (mode === 'login' && (!email || !email.includes('@'))) {
            form?.setError('email', 'Informe um e-mail válido para usar a chave de acesso.');
            return;
        }
        if (!browserSupportsWebAuthn()) {
            setError('Este navegador não oferece chaves de acesso nesta página. Use um navegador compatível em HTTPS.');
            return;
        }

        request.current = new AbortController();
        const { signal } = request.current;
        onPendingChange(true);
        try {
            const options = await postVerification<PasskeyOptions>(optionsUrl, email ? { email } : {}, signal);
            if ((options.mode === 'register') !== (mode === 'register')) throw new Error();
            const credential =
                options.mode === 'register'
                    ? await startRegistration({ optionsJSON: options.publicKey })
                    : await startAuthentication({ optionsJSON: options.publicKey });
            onVerified(await finishVerification(verifyUrl, { credential, remember }, signal));
        } catch (cause) {
            if (!signal.aborted) {
                setError(passkeyError(cause));
                onPendingChange(false);
                request.current = null;
            }
        }
    }

    return (
        <div className="grid gap-2">
            <Button
                type="button"
                fullWidth
                size="lg"
                variant={secondary ? 'secondary' : 'primary'}
                className="h-12"
                isPending={pending}
                isDisabled={disabled || pending || form?.processing}
                onPress={verify}
            >
                {pending ? (
                    <Spinner size="sm" color="current" aria-label="Verificando a chave" />
                ) : (
                    <KeyRound aria-hidden="true" className="size-4" />
                )}
                {labels[mode]}
            </Button>
            <div className="min-h-10" role="alert">
                {error && <ErrorMessage>{error}</ErrorMessage>}
            </div>
        </div>
    );
}
