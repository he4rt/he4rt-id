import { Input } from '@/components/ui/input';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField, NewPasswordFields } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';
import type { ResetLink } from '../types';
import { authUrls } from '../urls';

export default function ResetPassword({ link }: { link: ResetLink | null }) {
    if (!link) {
        return (
            <AccountLayout
                title="Link indisponível"
                description="Este link é inválido, já foi usado ou expirou. Peça um novo para recuperar o acesso."
                footer={
                    <AuthLink href={panelUrls.login()} back>
                        Voltar para o login
                    </AuthLink>
                }
            >
                <AuthLink href={authUrls.forgotPassword()} primary>
                    Solicitar novo link
                </AuthLink>
            </AccountLayout>
        );
    }

    return (
        <AccountLayout
            title="Redefinir senha"
            description="Ao salvar a nova senha, você sairá da conta em todos os dispositivos."
            footer={
                <AuthLink href={authUrls.forgotPassword()} back>
                    Solicitar novo link
                </AuthLink>
            }
        >
            <AuthForm action={authUrls.resetPassword()} submit="Salvar nova senha">
                <Input type="hidden" name="token" value={link.token} />
                <AuthField name="email" label="E-mail" autoComplete="username" value={link.email} readOnly />
                <NewPasswordFields />
            </AuthForm>
        </AccountLayout>
    );
}
