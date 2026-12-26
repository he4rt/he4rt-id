import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';
import { authUrls } from '../urls';

export default function ConfirmPassword() {
    return (
        <AccountLayout
            title="Confirmar senha"
            description="Para proteger sua conta, confirme sua senha. Você terá 10 minutos para concluir a ação."
            footer={
                <AuthLink href={panelUrls.security()} back>
                    Voltar para Segurança
                </AuthLink>
            }
        >
            <AuthForm action={authUrls.confirmPassword()} submit="Confirmar senha">
                <AuthField name="password" label="Senha atual" autoComplete="current-password" />
            </AuthForm>
        </AccountLayout>
    );
}
