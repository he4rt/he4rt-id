import { Button, Description, FieldError, InputGroup, Label, TextField } from '@heroui/react';
import { useFormContext } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';

import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';

type AuthFieldProps = {
    name: 'name' | 'email' | 'password' | 'password_confirmation' | 'current_password';
    label: string;
    autoComplete: 'name' | 'username' | 'current-password' | 'new-password';
    value?: string;
    readOnly?: boolean;
    placeholder?: string;
    hint?: string;
    action?: ReactNode;
};

function fieldMessage(error?: string) {
    if (error === 'These credentials do not match our records.') return 'E-mail ou senha incorretos.';
    if (error?.startsWith('Too many login attempts.')) return 'Muitas tentativas. Aguarde um minuto.';
    if (error === 'This password reset token is invalid.') return 'Link inválido ou expirado. Solicite outro link.';
    return error;
}

export function AuthField(props: AuthFieldProps) {
    const form = useFormContext();
    const { name } = props;
    const kind = name === 'password_confirmation' || name === 'current_password' ? 'password' : name;
    // React Aria keeps its own input value when Inertia resets individual DOM fields.
    const resetPassword = kind === 'password' && form?.processing;

    return (
        <FieldControl
            key={resetPassword ? 'submitting' : name}
            {...props}
            kind={kind}
            processing={form?.processing}
            error={fieldMessage(form?.errors[name])}
            onChange={() => form?.clearErrors(name)}
        />
    );
}

type FieldControlProps = AuthFieldProps & {
    kind: 'name' | 'email' | 'password';
    processing?: boolean;
    error?: string;
    onChange: () => void;
};

function FieldControl({
    name,
    kind,
    label,
    autoComplete,
    hint,
    placeholder,
    action,
    value,
    readOnly,
    processing,
    error,
    onChange,
}: FieldControlProps) {
    const [visible, setVisible] = useState(false);
    const isPassword = kind === 'password';
    const Icon = { name: UserRound, email: Mail, password: LockKeyhole }[kind];
    const Visibility = visible ? EyeOff : Eye;

    return (
        <TextField
            name={name}
            type={kind === 'email' ? 'email' : isPassword && !visible ? 'password' : 'text'}
            autoComplete={autoComplete}
            defaultValue={value}
            isReadOnly={readOnly || processing}
            isRequired
            isInvalid={Boolean(error)}
            onChange={error ? onChange : undefined}
            validationBehavior="aria"
            variant="secondary"
            className="gap-1.5"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-2">
                <Label className="font-semibold">{label}</Label>
                {action}
            </div>
            <InputGroup className="h-12" variant="secondary">
                <InputGroup.Prefix className="text-muted">
                    <Icon aria-hidden="true" className="size-4" />
                </InputGroup.Prefix>
                <InputGroup.Input placeholder={placeholder} className="h-full text-base" />
                {isPassword && (
                    <InputGroup.Suffix className="ps-1 pe-0.5">
                        <Button
                            type="button"
                            isIconOnly
                            variant="ghost"
                            isDisabled={processing}
                            preventFocusOnPress
                            aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}
                            onPress={() => setVisible(!visible)}
                            className="size-11 text-foreground/65"
                        >
                            <Visibility aria-hidden="true" className="size-5" />
                        </Button>
                    </InputGroup.Suffix>
                )}
            </InputGroup>
            <div className="flex min-h-5 items-start" aria-live="polite">
                {error ? (
                    <FieldError className="px-0 transition-opacity">{error}</FieldError>
                ) : (
                    hint && <Description className="px-0">{hint}</Description>
                )}
            </div>
        </TextField>
    );
}

export function NewPasswordFields({ label = 'Senha' }: { label?: string }) {
    return (
        <>
            <AuthField
                name="password"
                label={label}
                autoComplete="new-password"
                placeholder="Crie uma senha"
                hint="Pelo menos 8 caracteres."
            />
            <AuthField
                name="password_confirmation"
                label="Confirmar senha"
                autoComplete="new-password"
                placeholder="Repita a senha"
            />
        </>
    );
}
