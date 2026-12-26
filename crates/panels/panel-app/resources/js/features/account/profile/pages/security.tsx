import { GuideLink } from '../../../../components/guide-link';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { useIdentity } from '../../../../hooks/use-identity';
import { FactorSection } from '../components/factor-section';
import { RecoverySection } from '../components/recovery-section';
import { SessionList } from '../components/session-list';
import { profileUrls } from '../urls';
import { StatusBadge } from '@/components/data-display/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { Input } from '@/components/ui/input';
import { AuthField, NewPasswordFields } from '../../../../components/auth-field';
import { PanelLayout } from '../../../../layouts/panel-layout';
import { panelUrls } from '../../../../lib/urls';
import { SettingsForm } from '../components/settings-form';
import type { SecurityPage } from '../types';

export default function Security({
    account,
    devices,
    passkeyEnrolled,
    totpEnabled,
    totpEnrolled,
    passwordOnly,
    recoveryCodes,
    recentProof,
}: SecurityPage) {
    const { enabled } = useIdentity();
    const setup = enabled ? profileUrls.enroll() : panelUrls.twoFactor();
    const management = enabled ? { recentProof, only: passkeyEnrolled !== totpEnrolled } : undefined;
    return (
        <PanelLayout account={account} title="Segurança">
            <div className="grid grid-cols-1 gap-6">
                {enabled && <SessionList devices={devices} />}
                {passwordOnly ? (
                    <FormSection
                        title="Verificação em duas etapas"
                        description="O ambiente de testes está configurado para pedir apenas a senha."
                    >
                        <StatusBadge status="warning">Desativada neste ambiente</StatusBadge>
                    </FormSection>
                ) : (
                    <FactorSection
                        factor="passkey"
                        description={
                            enabled
                                ? 'Confirme o acesso após digitar a senha usando sua biometria, o PIN ou uma chave física.'
                                : 'Entre sem senha com a biometria, o PIN do dispositivo ou uma chave de segurança como a YubiKey.'
                        }
                        enrolled={passkeyEnrolled}
                        enrollUrl={setup}
                        management={management}
                    />
                )}
                {totpEnabled && !passwordOnly && (
                    <FactorSection
                        factor="authenticator"
                        description="Use um código temporário de seis dígitos para confirmar sua identidade depois de entrar com a senha."
                        enrolled={totpEnrolled}
                        enrollUrl={setup}
                        management={management}
                    />
                )}
                {enabled && !passwordOnly && <RecoverySection remaining={recoveryCodes} recentProof={recentProof} />}
                {enabled && (
                    <FormSection
                        title="Tokens pessoais"
                        description="Permita que uma ferramenta de linha de comando consulte seu nome e ID."
                    >
                        <Button
                            variant="secondary"
                            className="min-h-11 w-full sm:w-auto"
                            onPress={() => router.visit(profileUrls.tokens())}
                        >
                            Gerenciar tokens
                        </Button>
                    </FormSection>
                )}
                <SettingsForm
                    action={panelUrls.security()}
                    title="Alterar senha"
                    description={
                        enabled
                            ? 'Você continua neste navegador. As outras sessões serão encerradas, os tokens pessoais serão revogados e todos os agentes MCP precisarão de nova autorização.'
                            : 'Ao trocar sua senha, você continuará conectado neste dispositivo e sairá dos demais.'
                    }
                    submit="Alterar senha"
                >
                    {enabled && <GuideLink href={profileUrls.mcpGuide()}>Como reconectar agentes MCP</GuideLink>}
                    <Input type="hidden" name="username" autoComplete="username" value={account.email} />
                    <AuthField
                        name="current_password"
                        label="Senha atual"
                        autoComplete="current-password"
                        placeholder="Digite sua senha atual"
                    />
                    <NewPasswordFields label="Nova senha" />
                </SettingsForm>
            </div>
        </PanelLayout>
    );
}
