import { Form, router } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import type { TeamPage } from '../types';
import { teamUrls } from '../urls';
import { TeamOperation } from './team-operation';

export function TeamMembers({ team, canManage, members }: Pick<TeamPage, 'team' | 'canManage' | 'members'>) {
    return (
        <Card className="ds-panel-padding min-w-0 gap-5 border border-border shadow-none">
            <Card.Header className="gap-1">
                <Typography.Heading level={2}>Membros ({members.length})</Typography.Heading>
                {canManage && (
                    <Card.Description>
                        Adicione uma conta existente pelo e-mail. A pessoa terá acesso imediato à equipe.
                    </Card.Description>
                )}
            </Card.Header>
            {canManage && (
                <Form
                    action={teamUrls.members(team.id)}
                    method="post"
                    resetOnSuccess
                    noValidate
                    options={{ preserveScroll: true }}
                    onSuccess={() => router.flushAll()}
                >
                    <FormFields>
                        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-3">
                            <TextInput
                                name="email"
                                type="email"
                                label="E-mail do novo membro"
                                isRequired
                                maxLength={255}
                            />
                            <SubmitButton
                                className="h-12 sm:mb-6.5"
                                variant="secondary"
                                icon={<UserPlus aria-hidden="true" className="size-4" />}
                            >
                                Adicionar membro
                            </SubmitButton>
                        </div>
                    </FormFields>
                </Form>
            )}
            <ul className="min-w-0 divide-y divide-border">
                {members.map((member) => (
                    <li key={member.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
                        <div className="min-w-0 flex-1 basis-44">
                            <Typography.Paragraph weight="medium" truncate title={member.name}>
                                {member.name}
                            </Typography.Paragraph>
                            <Typography.Paragraph size="sm" color="muted" truncate title={member.email}>
                                {member.email}
                            </Typography.Paragraph>
                        </div>
                        {member.owner ? (
                            <Chip color="accent" variant="soft">
                                Proprietário
                            </Chip>
                        ) : (
                            canManage && (
                                <div className="flex flex-wrap gap-2">
                                    <TeamOperation
                                        transfer
                                        memberId={member.id}
                                        url={teamUrls.ownership(team.id)}
                                        label="Transferir propriedade"
                                        description={`${member.email} passará a administrar ${team.name}. Você continuará como membro.`}
                                    />
                                    <TeamOperation
                                        memberId={member.id}
                                        url={teamUrls.members(team.id)}
                                        label="Remover"
                                        description={`${member.email} perderá o acesso à equipe ${team.name}. A conta continuará ativa.`}
                                    />
                                </div>
                            )
                        )}
                    </li>
                ))}
            </ul>
        </Card>
    );
}
