import { PanelLayout } from '../../../../layouts/panel-layout';
import { ApplicationShortcut } from '../components/application-shortcut';
import { ApplicationList } from '../components/application-list';
import { CreateApplication } from '../components/create-application';
import { IntegrationGuide } from '../components/integration-guide';
import { IssuedCredentials } from '../components/issued-credentials';
import type { ApplicationsPage } from '../types';

export default function Applications({ account, applications, activity, issuer }: ApplicationsPage) {
    return (
        <PanelLayout account={account} title="He4rt Developers">
            <IssuedCredentials applications={applications} />
            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="grid min-w-0 gap-5">
                    {applications.length > 0 && <ApplicationShortcut count={applications.length} />}
                    <CreateApplication count={applications.length} />
                    <IntegrationGuide issuer={issuer} />
                </div>
                <ApplicationList
                    key={applications.length}
                    applications={applications}
                    activity={activity}
                    issuer={issuer}
                />
            </div>
        </PanelLayout>
    );
}
