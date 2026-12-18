import { Form, router } from '@inertiajs/react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { TeamFields } from '@/components/forms/team-fields';
import type { Team } from '../../../../lib/types';
import { panelUrls } from '../../../../lib/urls';

export function TeamForm({ team }: { team?: Team }) {
    return (
        <Form
            action={team ? panelUrls.team(team.id) : panelUrls.teams()}
            method={team ? 'put' : 'post'}
            noValidate
            options={{ preserveScroll: Boolean(team) }}
            onSuccess={() => router.flushAll()}
        >
            {({ errors, processing }) => (
                <FormFields>
                    <TeamFields team={team} errors={errors} disabled={processing} />
                    <SubmitButton fullWidth={!team} className="mt-6 h-12">
                        {team ? 'Salvar alterações' : 'Criar equipe'}
                    </SubmitButton>
                </FormFields>
            )}
        </Form>
    );
}
