import { TeamAvatar } from '@/components/data-display/team-avatar';
import { StatusAlert } from '@/components/feedback/status-alert';
import { FormSection } from '@/components/forms/form-section';
import { PageHeader } from '@/components/layouts/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { BackToTeams } from '../components/back-to-teams';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Link } from '@inertiajs/react';
import { Flag } from 'lucide-react';
import { TeamForm } from '../components/team-form';
import { TeamMembers } from '@/components/forms/team-members';
import type { TeamProps } from '../types';
import { teamUrls } from '../urls';

export default function ShowTeam({ team, members, ownerId, status }: TeamProps) {
    return (
        <div className="grid min-w-0 gap-6">
            <div className="flex min-w-0 items-start gap-3">
                <TeamAvatar team={team} />
                <PageHeader
                    title={team.name}
                    className="flex-1"
                    actions={
                        <>
                            <BackToTeams />
                            <Link
                                href={teamUrls.flags(team.slug)}
                                prefetch
                                className={buttonVariants({ variant: 'secondary' })}
                            >
                                <Flag aria-hidden="true" className="size-4" /> Flags da equipe
                            </Link>
                        </>
                    }
                />
            </div>
            {status && <StatusAlert>{status}</StatusAlert>}
            <TeamForm team={team} key={team.id} />
            <TeamMembers
                teamName={team.name}
                members={members.map((member) => ({ ...member, owner: member.id === ownerId }))}
                actions={{ members: teamUrls.members(team.id), ownership: teamUrls.ownership(team.id) }}
            />
            <FormSection
                title="Excluir equipe"
                description="A exclusão encerra o acesso de todos os membros e mantém as contas cadastradas."
            >
                <ConfirmVisit
                    action={teamUrls.show(team.id)}
                    method="delete"
                    trigger={<Button variant="danger-soft">Excluir equipe</Button>}
                    title="Excluir equipe?"
                    description={`A equipe ${team.name} será excluída para todos os membros. Essa ação não pode ser desfeita.`}
                    confirmLabel="Excluir equipe"
                    destructive
                />
            </FormSection>
        </div>
    );
}

ShowTeam.layout = [AdminLayout];
