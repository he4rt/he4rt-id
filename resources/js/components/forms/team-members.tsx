import { Form, router } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';

type TeamMembersProps = {
    teamName: string;
    members: { id: number; name: string; email: string; owner: boolean }[];
    actions?: { members: string; ownership: string };
};

export function TeamMembers({ teamName, members, actions }: TeamMembersProps) {
    return (
        <Card className="ds-panel-padding min-w-0 gap-5 border border-border shadow-none">
            <Card.Header className="gap-1">
                <Typography.Heading level={2}>Membros ({members.length})</Typography.Heading>
                {actions && (
                    <Card.Description>
                        Adicione uma conta existente pelo e-mail. A pessoa terá acesso imediato à equipe.
                    </Card.Description>
                )}
            </Card.Header>
            {actions && (
                <Form
                    action={actions.members}
                    method="post"
                    noValidate
                    resetOnSuccess
                    onSuccess={() => router.flushAll()}
                    options={{ preserveScroll: true }}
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
                                icon={<UserPlus className="size-4" aria-hidden="true" />}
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
                            <Typography.Paragraph color="muted" size="sm" truncate title={member.email}>
                                {member.email}
                            </Typography.Paragraph>
                        </div>
                        {member.owner ? (
                            <Chip color="accent" variant="soft">
                                Proprietário
                            </Chip>
                        ) : (
                            actions && (
                                <div className="flex flex-wrap gap-2">
                                    <ConfirmVisit
                                        action={actions.ownership}
                                        method="post"
                                        data={{ user_id: member.id }}
                                        trigger={
                                            <Button
                                                variant="secondary"
                                                aria-label={`Transferir propriedade para ${member.email}`}
                                            >
                                                Transferir propriedade
                                            </Button>
                                        }
                                        title="Transferir propriedade?"
                                        description={`${member.email} poderá administrar a equipe ${teamName}. O proprietário atual continuará como membro.`}
                                        confirmLabel="Transferir propriedade"
                                    />
                                    <ConfirmVisit
                                        action={actions.members}
                                        method="delete"
                                        data={{ user_id: member.id }}
                                        trigger={
                                            <Button variant="danger-soft" aria-label={`Remover ${member.email}`}>
                                                Remover
                                            </Button>
                                        }
                                        title="Remover membro?"
                                        description={`${member.email} perderá o acesso à equipe ${teamName}. A conta continuará ativa.`}
                                        confirmLabel="Remover membro"
                                        destructive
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
