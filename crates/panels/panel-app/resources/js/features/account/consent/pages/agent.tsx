import { AccountLayout } from '../../../../layouts/account-layout';
import { AgentConsent } from '../components/agent-consent';
import type { AgentConfirmation } from '../types';

export default function Agent(props: AgentConfirmation) {
    return (
        <AccountLayout
            title="Conectar agente ao He4rt ID?"
            description="Continue apenas se você iniciou a conexão. Confira o endereço de retorno, pois o próprio agente informa o nome."
        >
            <AgentConsent {...props} />
        </AccountLayout>
    );
}
