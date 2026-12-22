import { PanelLayout } from '../../../../layouts/panel-layout';
import { ActivityLog } from '../components/activity-log';
import { ApplicationList } from '../components/application-list';
import { CreateApplication } from '../components/create-application';
import { IntegrationGuide } from '../components/integration-guide';
import { IssuedCredentials } from '../components/issued-credentials';
import type { ApplicationsPage } from '../types';

export default function Applications({ account, applications, activity, issuer }: ApplicationsPage) {
    return (
        <PanelLayout account={account} title="He4rt Developers">
            <IssuedCredentials />
            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="grid min-w-0 gap-5">
                    <CreateApplication count={applications.length} />
                    <IntegrationGuide issuer={issuer} />
                </div>
                <div className="grid min-w-0 gap-6">
                    <ApplicationList applications={applications} issuer={issuer} />
                    <ActivityLog applications={applications} activity={activity} />
                </div>
            </div>
        </PanelLayout>
    );
}
