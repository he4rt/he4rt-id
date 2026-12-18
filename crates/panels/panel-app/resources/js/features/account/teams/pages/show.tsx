import { TeamAvatar } from '@/components/data-display/team-avatar';
import { FormSection } from '@/components/forms/form-section';
import { Typography } from '@/components/ui/typography';
import { PanelLayout } from '../../../../layouts/panel-layout';
import { panelUrls } from '../../../../lib/urls';
import { TeamForm } from '../components/team-form';
import { TeamMembers } from '@/components/forms/team-members';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import type { TeamPage } from '../types';
import { teamUrls } from '../urls';

export default function ShowTeam({ account, team, canManage, members, flags }: TeamPage) {
    return (
        <PanelLayout account={account} title="Equipe">
            <div className="grid min-w-0 gap-6">
                <FormSection
                    title="Identidade da equipe"
                    description={
                        canManage
                            ? 'O nome e a cor ajudam os membros a reconhecer a equipe ativa no menu.'
                            : 'Apenas o proprietário pode alterar os dados da equipe.'
                    }
                >
                    {canManage ? (
                        <TeamForm key={team.id} team={team} />
                    ) : (
                        <div className="flex min-w-0 items-center gap-3">
                            <TeamAvatar team={team} />
                            <div className="min-w-0">
                                <Typography.Paragraph truncate weight="semibold" title={team.name}>
                                    {team.name}
                                </Typography.Paragraph>
                                <Typography.Paragraph truncate color="muted" size="sm" title={team.slug}>
                                    {team.slug}
                                </Typography.Paragraph>
                            </div>
                        </div>
                    )}
                </FormSection>
                {(canManage || flags.memberDirectory) && (
                    <TeamMembers
                        teamName={team.name}
                        members={members}
                        actions={
                            canManage
                                ? { members: teamUrls.members(team.id), ownership: teamUrls.ownership(team.id) }
                                : undefined
                        }
                    />
                )}
                {canManage ? (
                    <FormSection
                        title="Excluir equipe"
                        description="Todos os membros perderão o acesso. As contas pessoais serão mantidas."
                    >
                        <ConfirmVisit
                            method="delete"
                            destructive
                            action={panelUrls.team(team.id)}
                            trigger={<Button variant="danger-soft">Excluir equipe</Button>}
                            title="Excluir equipe?"
                            confirmLabel="Excluir equipe"
                            description={`A equipe ${team.name} será excluída para todos. Esta ação não pode ser desfeita.`}
                        />
                    </FormSection>
                ) : (
                    <FormSection
                        title="Sair da equipe"
                        description="Você precisará ser adicionado novamente para recuperar o acesso."
                    >
                        <ConfirmVisit
                            method="delete"
                            destructive
                            action={teamUrls.leave(team.id)}
                            trigger={<Button variant="danger-soft">Sair da equipe</Button>}
                            title="Sair da equipe?"
                            confirmLabel="Sair da equipe"
                            description={`Você perderá o acesso à equipe ${team.name}.`}
                        />
                    </FormSection>
                )}
            </div>
        </PanelLayout>
    );
}
