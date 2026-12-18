import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';
import { authUrls } from '../urls';

export default function Login() {
    return (
        <AccountLayout
            title="Entrar"
            description="Use seu e-mail e senha para acessar o painel."
            footer={
                <p>
                    Ainda não tem conta? <AuthLink href={panelUrls.register()}>Criar conta</AuthLink>
                </p>
            }
        >
            <AuthForm action={panelUrls.login()} submit="Entrar">
                <AuthField name="email" label="E-mail" autoComplete="username" placeholder="voce@exemplo.com" />
                <AuthField
                    name="password"
                    label="Senha"
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    action={<AuthLink href={authUrls.forgotPassword()}>Esqueci minha senha</AuthLink>}
                />
            </AuthForm>
        </AccountLayout>
    );
}
