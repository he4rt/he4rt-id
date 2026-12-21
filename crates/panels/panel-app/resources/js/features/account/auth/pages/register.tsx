import { useIdentity } from '../../../../hooks/use-identity';
import { Typography } from '@/components/ui/typography';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField, NewPasswordFields } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';

export default function Register() {
    const { enabled, query } = useIdentity();
    return (
        <AccountLayout
            title="Criar conta"
            description={
                enabled
                    ? 'Na próxima etapa, você vai proteger sua conta com um aplicativo autenticador.'
                    : 'Preencha seus dados para começar.'
            }
            footer={
                <Typography.Paragraph size="sm" align="center" color="muted">
                    Já tem conta?{' '}
                    <AuthLink href={panelUrls.login() + query} back>
                        Entrar
                    </AuthLink>
                </Typography.Paragraph>
            }
        >
            <AuthForm action={panelUrls.register() + query} submit="Criar conta">
                <AuthField name="name" label="Nome" autoComplete="name" placeholder="Seu nome" />
                <AuthField name="email" label="E-mail" autoComplete="username" placeholder="voce@exemplo.com" />
                <NewPasswordFields />
            </AuthForm>
        </AccountLayout>
    );
}
