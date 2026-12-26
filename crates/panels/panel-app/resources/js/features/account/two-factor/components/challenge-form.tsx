import { Smartphone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SubmitButton } from '@/components/forms/submit-button';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Description } from '@/components/ui/description';
import { ErrorMessage } from '@/components/ui/error-message';
import { Form } from '@/components/ui/form';
import { useIdentity } from '../../../../hooks/use-identity';
import { Typography } from '@/components/ui/typography';
import { PasskeyButton } from '../../../../components/passkey-button';
import { finishVerification, postVerification, verificationError } from '../../../../lib/verification';
import type { AuthenticatorSetup, ChallengePage } from '../types';
import { twoFactorUrls } from '../urls';
import { AuthenticatorCode } from './authenticator-code';

type ChallengeFormProps = ChallengePage & {
    onVerified: (recoveryCodes: string[] | null) => void;
    onRecover: () => void;
};

export function ChallengeForm({
    canEnroll,
    registration,
    rememberDays,
    totpEnabled,
    totpEnrolled,
    recoveryEnabled,
    onVerified,
    onRecover,
}: ChallengeFormProps) {
    const { query } = useIdentity();
    const [remember, setRemember] = useState(false);
    const [setup, setSetup] = useState<AuthenticatorSetup>();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [totpPending, setTotpPending] = useState(false);
    const [passkeyPending, setPasskeyPending] = useState(false);
    const request = useRef<AbortController | null>(null);
    const pending = totpPending || passkeyPending;
    const allowEnrollment = canEnroll;
    const showTotp = totpEnabled && (totpEnrolled || allowEnrollment);
    const showPasskey = !registration || allowEnrollment;
    const needsCode = totpEnrolled || Boolean(setup);

    useEffect(() => () => request.current?.abort(), []);

    async function submitTotp() {
        if (pending || request.current || !showTotp) return;
        if (needsCode && code.length !== 6) {
            setError('Informe os seis dígitos do código.');
            return;
        }

        request.current = new AbortController();
        const { signal } = request.current;
        setTotpPending(true);
        setError('');
        try {
            if (needsCode) {
                onVerified(await finishVerification(twoFactorUrls.verifyTotp() + query, { code, remember }, signal));
                return;
            }
            const options = await postVerification<AuthenticatorSetup>(twoFactorUrls.totpOptions() + query, {}, signal);
            setSetup(options);
        } catch (cause) {
            if (signal.aborted) return;
            setCode('');
            setError(
                verificationError(
                    cause,
                    needsCode
                        ? 'Código inválido ou expirado. Confira o aplicativo e tente novamente.'
                        : 'Não foi possível configurar o aplicativo. Tente novamente.',
                ),
            );
        }
        request.current = null;
        setTotpPending(false);
    }

    if (!showPasskey && !showTotp) {
        return (
            <Typography.Paragraph size="sm">
                Para cadastrar um método de verificação, saia da conta e entre novamente com sua senha.
            </Typography.Paragraph>
        );
    }

    return (
        <Form
            className="grid gap-3"
            onSubmit={(event) => {
                event.preventDefault();
                void submitTotp();
            }}
        >
            {showTotp && needsCode && (
                <AuthenticatorCode
                    setup={setup}
                    code={code}
                    error={error}
                    disabled={pending}
                    onChange={(value) => {
                        setCode(value);
                        setError('');
                    }}
                />
            )}
            {rememberDays > 0 && (
                <Checkbox isSelected={remember} onChange={setRemember} isDisabled={pending} className="mb-2">
                    <Checkbox.Content>
                        <Checkbox.Control>
                            <Checkbox.Indicator />
                        </Checkbox.Control>
                        Confiar neste navegador por {rememberDays} {rememberDays === 1 ? 'dia' : 'dias'}
                    </Checkbox.Content>
                    <Description>Marque apenas em um dispositivo de uso pessoal.</Description>
                </Checkbox>
            )}
            {showTotp && (
                <>
                    <SubmitButton
                        fullWidth
                        size="lg"
                        className="h-12"
                        processing={totpPending}
                        isDisabled={pending}
                        icon={<Smartphone aria-hidden="true" className="size-4" />}
                        iconPosition="start"
                    >
                        {needsCode ? 'Confirmar código' : 'Configurar autenticador'}
                    </SubmitButton>
                    {!needsCode && error && <ErrorMessage role="alert">{error}</ErrorMessage>}
                    {setup && (
                        <Button
                            type="button"
                            variant="ghost"
                            isDisabled={pending}
                            onPress={() => {
                                setSetup(undefined);
                                setCode('');
                                setError('');
                            }}
                        >
                            Cancelar configuração
                        </Button>
                    )}
                </>
            )}
            {showPasskey && (
                <PasskeyButton
                    mode={registration ? 'register' : 'authenticate'}
                    optionsUrl={twoFactorUrls.passkeyOptions() + query}
                    verifyUrl={twoFactorUrls.verifyPasskey() + query}
                    secondary={showTotp}
                    pending={passkeyPending}
                    disabled={totpPending}
                    onPendingChange={setPasskeyPending}
                    remember={remember}
                    onVerified={onVerified}
                />
            )}
            {recoveryEnabled && !setup && (
                <Button
                    type="button"
                    variant="ghost"
                    fullWidth
                    className="min-h-11"
                    isDisabled={pending}
                    onPress={onRecover}
                >
                    Usar um código de recuperação
                </Button>
            )}
        </Form>
    );
}
