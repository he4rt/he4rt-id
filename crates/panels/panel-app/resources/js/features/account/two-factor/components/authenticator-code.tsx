import { QRCodeSVG } from 'qrcode.react';
import { useId } from 'react';
import { FormFields } from '@/components/forms/form-fields';
import { ErrorMessage } from '@/components/ui/error-message';
import { InputOTP } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { Typography } from '@/components/ui/typography';
import type { AuthenticatorSetup } from '../types';

type AuthenticatorCodeProps = {
    setup?: AuthenticatorSetup;
    code: string;
    onChange: (code: string) => void;
    disabled: boolean;
    error: string;
};

export function AuthenticatorCode({ setup, code, onChange, disabled, error }: AuthenticatorCodeProps) {
    const id = useId();

    return (
        <FormFields focusError={Boolean(error)}>
            {setup && (
                <div className="mb-5 grid gap-3">
                    <Typography.Paragraph size="sm">
                        No aplicativo autenticador, escaneie o QR Code ou digite a chave abaixo.
                    </Typography.Paragraph>
                    <QRCodeSVG
                        value={setup.uri}
                        size={192}
                        marginSize={4}
                        className="mx-auto max-w-full"
                        title="QR Code de configuração do autenticador"
                    />
                    <Typography.Code className="max-w-full wrap-anywhere select-all">{setup.secret}</Typography.Code>
                    <Typography.Paragraph size="xs" color="muted">
                        Guarde essa chave em segredo. Quem tiver acesso a ela poderá gerar códigos para sua conta.
                    </Typography.Paragraph>
                </div>
            )}
            <div className="grid justify-items-start gap-2">
                <Label htmlFor={id}>Código do autenticador</Label>
                <InputOTP
                    id={id}
                    value={code}
                    onChange={onChange}
                    isDisabled={disabled}
                    isInvalid={Boolean(error)}
                    aria-invalid={Boolean(error)}
                    aria-describedby={`${id}-error`}
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                    variant="secondary"
                >
                    <InputOTP.Group>
                        <InputOTP.Slot index={0} />
                        <InputOTP.Slot index={1} />
                        <InputOTP.Slot index={2} />
                    </InputOTP.Group>
                    <InputOTP.Separator />
                    <InputOTP.Group>
                        <InputOTP.Slot index={3} />
                        <InputOTP.Slot index={4} />
                        <InputOTP.Slot index={5} />
                    </InputOTP.Group>
                </InputOTP>
                <div id={`${id}-error`} className="min-h-5" role="alert">
                    {error && <ErrorMessage>{error}</ErrorMessage>}
                </div>
            </div>
        </FormFields>
    );
}
