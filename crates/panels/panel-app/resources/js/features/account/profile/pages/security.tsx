import { useIdentity } from '../../../../hooks/use-identity';
import { SessionList } from '../components/session-list';
import { profileUrls } from '../urls';
import { Link } from '@inertiajs/react';
import { StatusBadge } from '@/components/data-display/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { buttonVariants } from '@/components/ui/button';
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
}: SecurityPage) {
    const { enabled } = useIdentity();
    const setup = enabled ? profileUrls.enroll() : panelUrls.twoFactor();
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
                    <FormSection
                        title="Chave de acesso"
                        description={
                            enabled
                                ? 'Confirme o acesso após digitar a senha usando sua biometria, o PIN ou uma chave física.'
                                : 'Entre sem senha com a biometria, o PIN do dispositivo ou uma chave de segurança como a YubiKey.'
                        }
                    >
                        {passkeyEnrolled ? (
                            <StatusBadge status="success">Chave cadastrada</StatusBadge>
                        ) : (
                            <Link href={setup} prefetch className={buttonVariants({ variant: 'secondary' })}>
                                Cadastrar chave de acesso
                            </Link>
                        )}
                    </FormSection>
                )}
                {totpEnabled && !passwordOnly && (
                    <FormSection
                        title="Aplicativo autenticador"
                        description="Use um código temporário de seis dígitos para confirmar sua identidade depois de entrar com a senha."
                    >
                        {totpEnrolled ? (
                            <StatusBadge status="success">Aplicativo configurado</StatusBadge>
                        ) : (
                            <Link href={setup} prefetch className={buttonVariants({ variant: 'secondary' })}>
                                Configurar autenticador
                            </Link>
                        )}
                    </FormSection>
                )}
                <SettingsForm
                    action={panelUrls.security()}
                    title="Alterar senha"
                    description="Ao trocar sua senha, você continuará conectado neste dispositivo e sairá dos demais."
                    submit="Alterar senha"
                >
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
