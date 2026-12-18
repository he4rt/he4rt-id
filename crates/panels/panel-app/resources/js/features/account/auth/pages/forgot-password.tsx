import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';
import { authUrls } from '../urls';

export default function ForgotPassword() {
    return (
        <AccountLayout
            title="Recuperar acesso"
            description="Informe o e-mail da sua conta para receber um link de redefinição de senha."
            footer={
                <AuthLink href={panelUrls.login()} back>
                    Voltar para o login
                </AuthLink>
            }
        >
            <AuthForm action={authUrls.forgotPassword()} submit="Enviar link">
                <AuthField name="email" label="E-mail" autoComplete="username" placeholder="voce@exemplo.com" />
            </AuthForm>
        </AccountLayout>
    );
}
