import { AccountLayout } from '../../../../layouts/account-layout';
import { Link } from '@inertiajs/react';
import { panelUrls } from '../../../../lib/urls';
import { AgentConsent } from '../components/agent-consent';
import type { AgentConfirmation } from '../types';

export default function Agent(props: AgentConfirmation) {
    if (props.answered) {
        return (
            <AccountLayout
                title="Pedido já respondido"
                description="Confira o resultado no agente. Para mudar a decisão, inicie uma nova conexão por lá."
            >
                <Link
                    prefetch
                    href={panelUrls.home()}
                    className="inline-flex min-h-11 items-center text-accent underline"
                >
                    Voltar para Minha conta
                </Link>
            </AccountLayout>
        );
    }
    return (
        <AccountLayout
            title="Conectar agente?"
            description="Continue apenas se você iniciou a conexão. Confira o endereço de retorno, pois o próprio agente informa o nome."
        >
            <AgentConsent {...props} />
        </AccountLayout>
    );
}
