import { useFormContext } from '@inertiajs/react';
import { Mail, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { PasswordInput } from '@/components/forms/password-input';
import { TextInput } from '@/components/forms/text-input';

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

export function AuthField({ value, readOnly, ...props }: AuthFieldProps) {
    const form = useFormContext();
    const { name } = props;
    const input = {
        ...props,
        defaultValue: value,
        isReadOnly: readOnly,
        isRequired: true,
        error: fieldMessage(form?.errors[name]),
    };

    if (name === 'name' || name === 'email') {
        const Icon = name === 'email' ? Mail : UserRound;
        return (
            <TextInput
                {...input}
                type={name === 'email' ? 'email' : 'text'}
                prefix={<Icon aria-hidden="true" className="size-4" />}
            />
        );
    }

    // React Aria keeps its own input value when Inertia resets individual DOM fields.
    return <PasswordInput key={form?.processing ? 'submitting' : name} {...input} />;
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
