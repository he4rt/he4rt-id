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

export default function Security({ account, passkeyEnrolled, totpEnabled, totpEnrolled }: SecurityPage) {
    return (
        <PanelLayout account={account} title="Segurança">
            <div className="grid gap-6">
                <FormSection
                    title="Chave de acesso"
                    description="Entre sem senha com a biometria, o PIN do dispositivo ou uma chave de segurança como a YubiKey."
                >
                    {passkeyEnrolled ? (
                        <StatusBadge status="success">Chave cadastrada</StatusBadge>
                    ) : (
                        <Link
                            href={panelUrls.twoFactor()}
                            prefetch
                            className={buttonVariants({ variant: 'secondary' })}
                        >
                            Cadastrar chave de acesso
                        </Link>
                    )}
                </FormSection>
                {totpEnabled && (
                    <FormSection
                        title="Aplicativo autenticador"
                        description="Use um código temporário de seis dígitos para confirmar sua identidade depois de entrar com a senha."
                    >
                        {totpEnrolled ? (
                            <StatusBadge status="success">Aplicativo configurado</StatusBadge>
                        ) : (
                            <Link
                                href={panelUrls.twoFactor()}
                                prefetch
                                className={buttonVariants({ variant: 'secondary' })}
                            >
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
