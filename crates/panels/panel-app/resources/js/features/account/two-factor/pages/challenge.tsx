import { useIdentity } from '../../../../hooks/use-identity';
import { LogoutForm } from '../../../../components/logout-form';
import { AccountLayout } from '../../../../layouts/account-layout';
import { ChallengeForm } from '../components/challenge-form';
import type { ChallengePage } from '../types';

export default function Challenge(props: ChallengePage) {
    const { enabled } = useIdentity();
    const instructions = props.totpEnrolled
        ? 'Digite o código de seis dígitos que aparece no seu aplicativo autenticador.'
        : 'Use um aplicativo como o Google Authenticator ou o 1Password para gerar seus códigos de acesso.';
    return (
        <AccountLayout
            title="Verificação em duas etapas"
            description={
                enabled
                    ? instructions
                    : props.totpEnabled
                      ? 'Confirme sua identidade com um aplicativo autenticador ou uma chave de acesso.'
                      : 'Use a biometria, o PIN do dispositivo ou uma chave de segurança como a YubiKey.'
            }
            footer={<LogoutForm />}
        >
            <ChallengeForm {...props} />
        </AccountLayout>
    );
}
