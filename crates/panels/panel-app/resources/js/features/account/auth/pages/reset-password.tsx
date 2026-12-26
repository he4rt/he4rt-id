import { GuideLink } from '../../../../components/guide-link';
import { Input } from '@/components/ui/input';
import { useIdentity } from '../../../../hooks/use-identity';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { AuthField, NewPasswordFields } from '../../../../components/auth-field';
import { AuthForm } from '../components/auth-form';
import { AuthLink } from '../components/auth-link';
import type { ResetLink } from '../types';
import { authUrls } from '../urls';

export default function ResetPassword({ link }: { link: ResetLink | null }) {
    const { enabled } = useIdentity();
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
            description={
                enabled
                    ? 'Você sairá da conta em todos os dispositivos. Seus tokens pessoais serão revogados e seus agentes MCP precisarão de nova autorização.'
                    : 'Ao salvar a nova senha, você sairá da conta em todos os dispositivos.'
            }
            footer={
                <AuthLink href={authUrls.forgotPassword()} back>
                    Solicitar novo link
                </AuthLink>
            }
        >
            {enabled && <GuideLink href={authUrls.mcpGuide()}>Como reconectar agentes MCP</GuideLink>}
            <AuthForm action={authUrls.resetPassword()} submit="Salvar nova senha">
                <Input type="hidden" name="token" value={link.token} />
                <AuthField name="email" label="E-mail" autoComplete="username" value={link.email} readOnly />
                <NewPasswordFields />
            </AuthForm>
        </AccountLayout>
    );
}
