import { PanelLayout } from '../../../../layouts/panel-layout';
import { AgentPrompt } from '../components/agent-prompt';
import { ApplicationList } from '../components/application-list';
import type { ApplicationsPage } from '../types';

export default function Applications({ account, issuer, applications, limit }: ApplicationsPage) {
    return (
        <PanelLayout account={account} title="He4rt Developers">
            <div className="grid min-w-0 gap-6">
                {applications.length === 0 && <AgentPrompt issuer={issuer} />}
                <ApplicationList applications={applications} limit={limit} />
            </div>
        </PanelLayout>
    );
}
