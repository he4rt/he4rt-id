import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { LogoutForm } from '../../../../components/logout-form';
import { RecoveryCodes } from '../../../../components/recovery-codes';
import { useIdentity } from '../../../../hooks/use-identity';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { ChallengeForm } from '../components/challenge-form';
import { RecoveryForm } from '../components/recovery-form';
import type { ChallengePage } from '../types';
import { twoFactorUrls } from '../urls';

function introduction({ registration, canEnroll, totpEnabled, totpEnrolled }: ChallengePage, enabled: boolean) {
    if (enabled && registration && !totpEnrolled) {
        return {
            title: 'Proteja sua conta',
            description:
                'Escolha como confirmar que é você ao entrar. O autenticador gera códigos no celular. A chave de acesso usa a biometria ou o PIN do aparelho.',
        };
    }
    const title = 'Verificação em duas etapas';
    if (!enabled) {
        return {
            title,
            description: totpEnabled
                ? 'Confirme sua identidade com um aplicativo autenticador ou uma chave de acesso.'
                : 'Use a biometria, o PIN do dispositivo ou uma chave de segurança como a YubiKey.',
        };
    }
    return {
        title,
        description:
            registration && !canEnroll
                ? 'Digite o código do aplicativo autenticador.'
                : 'Use o aplicativo autenticador ou uma chave de acesso para confirmar sua identidade.',
    };
}

export default function Challenge(props: ChallengePage) {
    const { enabled, query } = useIdentity();
    const setup = new URLSearchParams(usePage().url.split('?')[1]).has('setup');
    const [codes, setCodes] = useState<string[]>();
    const [recovering, setRecovering] = useState(false);

    // A sign-in in progress always continues. Security opened this page when there is none.
    function leave() {
        window.location.replace(!query && setup ? panelUrls.security() : panelUrls.home() + query);
    }

    if (codes) {
        return (
            <AccountLayout
                title="Guarde seus códigos de recuperação"
                description="Se você perder o autenticador ou a chave, um destes códigos libera a entrada. Cada um funciona uma vez."
            >
                <RecoveryCodes codes={codes} />
                <Button fullWidth size="lg" className="mt-6 h-12" onPress={leave}>
                    Já guardei os códigos
                </Button>
            </AccountLayout>
        );
    }

    if (recovering) {
        return (
            <AccountLayout
                title="Recuperar o acesso"
                description="Digite um dos códigos que você guardou ao proteger a conta. Ele deixa de valer depois de usado."
                footer={<LogoutForm centered />}
            >
                <RecoveryForm
                    url={twoFactorUrls.recovery() + query}
                    onVerified={leave}
                    onCancel={() => setRecovering(false)}
                />
            </AccountLayout>
        );
    }

    return (
        <AccountLayout {...introduction(props, enabled)} footer={<LogoutForm centered />}>
            <ChallengeForm
                {...props}
                onVerified={(issued) => (issued ? setCodes(issued) : leave())}
                onRecover={() => setRecovering(true)}
            />
        </AccountLayout>
    );
}
