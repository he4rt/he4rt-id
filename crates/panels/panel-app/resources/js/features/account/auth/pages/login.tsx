import { useIdentity } from '../../../../hooks/use-identity';
import { Typography } from '@/components/ui/typography';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';
import type { LoginPage } from '../types';
import { authUrls } from '../urls';

export default function Login({ flags: { registrationEnabled } }: LoginPage) {
    const { enabled, query } = useIdentity();
    return (
        <AccountLayout
            title="Entrar"
            description={
                enabled
                    ? 'Use sua conta para acessar os aplicativos da He4rt.'
                    : 'Informe seu e-mail e entre com a senha ou uma chave de acesso.'
            }
            footer={
                registrationEnabled && (
                    <Typography.Paragraph size="sm" color="muted" align="center">
                        Ainda não tem conta? <AuthLink href={panelUrls.register() + query}>Criar conta</AuthLink>
                    </Typography.Paragraph>
                )
            }
        >
            <AuthForm action={panelUrls.login() + query} submit="Entrar" allowPasskey={!enabled}>
                <AuthField name="email" label="E-mail" autoComplete="username" placeholder="voce@exemplo.com" />
                <AuthField
                    name="password"
                    label="Senha"
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    action={!enabled && <AuthLink href={authUrls.forgotPassword()}>Esqueci minha senha</AuthLink>}
                />
            </AuthForm>
        </AccountLayout>
    );
}
