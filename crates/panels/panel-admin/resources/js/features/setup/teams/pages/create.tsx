import { PageHeader } from '@/components/layouts/page-header';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { BackToTeams } from '../components/back-to-teams';
import { TeamForm } from '../components/team-form';

export default function CreateTeam() {
    return (
        <div className="grid min-w-0 gap-6">
            <PageHeader title="Criar equipe" actions={<BackToTeams />} />
            <TeamForm />
        </div>
    );
}

CreateTeam.layout = [AdminLayout];
