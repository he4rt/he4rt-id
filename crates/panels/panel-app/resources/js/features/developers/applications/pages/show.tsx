import { PanelLayout } from '../../../../layouts/panel-layout';
import { ActivityLog } from '../components/activity-log';
import { ApplicationDetails } from '../components/application-details';
import { BackLink } from '../components/back-link';
import { IntegrationGuide } from '../components/integration-guide';
import { IssuedCredentials } from '../components/issued-credentials';
import type { ApplicationPage } from '../types';

export default function ShowApplication({ account, application, activity, issuer }: ApplicationPage) {
    return (
        <PanelLayout account={account} title={application.name}>
            <BackLink />
            <IssuedCredentials app={application} />
            <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <ApplicationDetails key={application.id} application={application} issuer={issuer} />
                <div className="grid min-w-0 gap-6">
                    <ActivityLog activity={activity} />
                    <IntegrationGuide issuer={issuer} />
                </div>
            </div>
        </PanelLayout>
    );
}
