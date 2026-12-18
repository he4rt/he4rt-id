import { Typography } from '@/components/ui/typography';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField, NewPasswordFields } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';

export default function Register() {
    return (
        <AccountLayout
            title="Criar conta"
            description="Preencha seus dados para começar."
            footer={
                <Typography.Paragraph size="sm" align="center" color="muted">
                    Já tem conta?{' '}
                    <AuthLink href={panelUrls.login()} back>
                        Entrar
                    </AuthLink>
                </Typography.Paragraph>
            }
        >
            <AuthForm action={panelUrls.register()} submit="Criar conta">
                <AuthField name="name" label="Nome" autoComplete="name" placeholder="Seu nome" />
                <AuthField name="email" label="E-mail" autoComplete="username" placeholder="voce@exemplo.com" />
                <NewPasswordFields />
            </AuthForm>
        </AccountLayout>
    );
}
