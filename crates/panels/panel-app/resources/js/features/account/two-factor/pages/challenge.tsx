import { useIdentity } from '../../../../hooks/use-identity';
import { LogoutForm } from '../../../../components/logout-form';
import { AccountLayout } from '../../../../layouts/account-layout';
import { ChallengeForm } from '../components/challenge-form';
import type { ChallengePage } from '../types';

export default function Challenge(props: ChallengePage) {
    const { enabled } = useIdentity();
    const instructions =
        props.registration && !props.canEnroll
            ? 'Digite o código do aplicativo autenticador.'
            : 'Use o aplicativo autenticador ou uma chave de acesso para confirmar sua identidade.';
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
