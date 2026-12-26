import { useIdentity } from '../../../../hooks/use-identity';
import { AvatarForm } from '../components/avatar-form';
import { EmailSection } from '../components/email-section';
import { AuthField } from '../../../../components/auth-field';
import { PanelLayout } from '../../../../layouts/panel-layout';
import type { AccountPage } from '../../../../lib/types';
import { panelUrls } from '../../../../lib/urls';
import { SettingsForm } from '../components/settings-form';

export default function EditProfile({ account }: AccountPage) {
    const { enabled } = useIdentity();
    return (
        <PanelLayout account={account} title="Meu perfil">
            <div className="grid grid-cols-1 gap-6">
                {enabled && <AvatarForm account={account} />}
                <SettingsForm
                    action={panelUrls.profile()}
                    title="Dados pessoais"
                    description="Este e-mail serve para entrar e recuperar o acesso. Confirme sua senha para salvar as alterações."
                    submit="Salvar alterações"
                >
                    <AuthField
                        key={`name-${account.name}`}
                        name="name"
                        label="Nome"
                        autoComplete="name"
                        value={account.name}
                    />
                    <AuthField
                        key={`email-${account.email}`}
                        name="email"
                        label="E-mail"
                        autoComplete="username"
                        value={account.email}
                    />
                    <AuthField
                        name="current_password"
                        label="Senha atual"
                        autoComplete="current-password"
                        placeholder="Digite sua senha"
                    />
                </SettingsForm>
                {enabled && <EmailSection account={account} />}
            </div>
        </PanelLayout>
    );
}
