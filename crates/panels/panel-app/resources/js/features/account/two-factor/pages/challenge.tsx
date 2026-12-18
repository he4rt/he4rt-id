import { LogoutForm } from '../../../../components/logout-form';
import { AccountLayout } from '../../../../layouts/account-layout';
import { ChallengeForm } from '../components/challenge-form';
import type { ChallengePage } from '../types';

export default function Challenge(props: ChallengePage) {
    return (
        <AccountLayout
            title="Verificação em duas etapas"
            description={
                props.totpEnabled
                    ? 'Confirme sua identidade com um aplicativo autenticador ou uma chave de acesso.'
                    : 'Use a biometria, o PIN do dispositivo ou uma chave de segurança como a YubiKey.'
            }
            footer={<LogoutForm />}
        >
            <ChallengeForm {...props} />
        </AccountLayout>
    );
}
