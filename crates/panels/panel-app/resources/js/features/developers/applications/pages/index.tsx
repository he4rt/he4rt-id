import { PanelLayout } from '../../../../layouts/panel-layout';
import { ApplicationList } from '../components/application-list';
import type { ApplicationsPage } from '../types';

export default function Applications({ account, applications, limit }: ApplicationsPage) {
    return (
        <PanelLayout account={account} title="He4rt Developers">
            <ApplicationList applications={applications} limit={limit} />
        </PanelLayout>
    );
}
