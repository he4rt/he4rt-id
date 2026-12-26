import { PanelLayout } from '../../../../layouts/panel-layout';
import { AgentPrompt } from '../components/agent-prompt';
import { BackLink } from '../components/back-link';
import { CreateApplication } from '../components/create-application';
import { IntegrationGuide } from '../components/integration-guide';
import type { CreateApplicationPage } from '../types';

export default function NewApplication({
    account,
    issuer,
    count,
    limit,
    draft,
    draftUnavailable,
}: CreateApplicationPage) {
    return (
        <PanelLayout account={account} title="Nova aplicação">
            <BackLink />
            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <CreateApplication count={count} limit={limit} draft={draft} draftUnavailable={draftUnavailable} />
                <div className="grid min-w-0 gap-6">
                    <AgentPrompt issuer={issuer} />
                    <IntegrationGuide issuer={issuer} />
                </div>
            </div>
        </PanelLayout>
    );
}
