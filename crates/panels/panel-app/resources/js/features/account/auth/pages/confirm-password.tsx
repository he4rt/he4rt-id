import { AccountLayout } from '../../../../layouts/account-layout';
import { Form, router } from '@inertiajs/react';
import { SubmitButton } from '@/components/forms/submit-button';
import { AuthField } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import type { PasswordConfirmation } from '../types';
import { authUrls } from '../urls';

export default function ConfirmPassword({ intention }: PasswordConfirmation) {
    return (
        <AccountLayout
            title="Confirmar senha"
            description="Para proteger sua conta, confirme sua senha. Você terá 10 minutos para concluir a ação."
            footer={
                <Form
                    action={authUrls.confirmPassword()}
                    method="delete"
                    transform={() => ({ intention })}
                    onSuccess={() => router.flushAll()}
                >
                    <SubmitButton variant="ghost" className="min-h-11" pendingLabel="Cancelando">
                        Voltar para Segurança
                    </SubmitButton>
                </Form>
            }
        >
            <AuthForm action={authUrls.confirmPassword()} submit="Confirmar senha">
                <AuthField name="password" label="Senha atual" autoComplete="current-password" />
            </AuthForm>
        </AccountLayout>
    );
}
