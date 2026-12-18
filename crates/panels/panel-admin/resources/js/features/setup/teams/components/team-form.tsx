import { Form, router } from '@inertiajs/react';
import { FormFields } from '@/components/forms/form-fields';
import { FormSection } from '@/components/forms/form-section';
import { SubmitButton } from '@/components/forms/submit-button';
import { TeamFields } from '@/components/forms/team-fields';
import { TextInput } from '@/components/forms/text-input';
import type { Team } from '../types';
import { teamUrls } from '../urls';

export function TeamForm({ team }: { team?: Team }) {
    return (
        <FormSection
            title="Dados da equipe"
            description={
                team
                    ? 'O nome, o identificador e a cor aparecem no painel dos membros.'
                    : 'A conta indicada poderá editar a equipe e gerenciar os membros.'
            }
        >
            <Form
                action={team ? teamUrls.show(team.id) : teamUrls.index()}
                method={team ? 'patch' : 'post'}
                noValidate
                onSuccess={() => router.flushAll()}
                options={{ preserveScroll: Boolean(team) }}
            >
                {({ errors, processing }) => (
                    <FormFields>
                        <div className="grid min-w-0 gap-4">
                            {!team && (
                                <TextInput
                                    name="owner_email"
                                    type="email"
                                    label="E-mail do proprietário"
                                    hint="Use uma conta já cadastrada."
                                    isRequired
                                    maxLength={255}
                                />
                            )}
                            <TeamFields team={team} errors={errors} disabled={processing} />
                            <SubmitButton className="justify-self-start">
                                {team ? 'Salvar alterações' : 'Criar equipe'}
                            </SubmitButton>
                        </div>
                    </FormFields>
                )}
            </Form>
        </FormSection>
    );
}
