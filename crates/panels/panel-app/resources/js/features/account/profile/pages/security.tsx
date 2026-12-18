import { AuthField, NewPasswordFields } from '../../../../components/auth-field';
import { PanelLayout } from '../../../../layouts/panel-layout';
import type { AccountPage } from '../../../../lib/types';
import { panelUrls } from '../../../../lib/urls';
import { SettingsForm } from '../components/settings-form';

export default function Security({ account }: AccountPage) {
    return (
        <PanelLayout account={account} title="Segurança">
            <SettingsForm
                action={panelUrls.security()}
                title="Alterar senha"
                description="Ao trocar sua senha, você continuará conectado neste dispositivo e sairá dos demais."
                submit="Alterar senha"
            >
                <input type="hidden" name="username" autoComplete="username" value={account.email} />
                <AuthField
                    name="current_password"
                    label="Senha atual"
                    autoComplete="current-password"
                    placeholder="Digite sua senha atual"
                />
                <NewPasswordFields label="Nova senha" />
            </SettingsForm>
        </PanelLayout>
    );
}
