import { Form, router } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { FormFields } from '@/components/forms/form-fields';
import { FormSection } from '@/components/forms/form-section';
import { SubmitButton } from '@/components/forms/submit-button';

type SettingsFormProps = {
    action: string;
    submit: string;
    title: string;
    description: string;
    children: ReactNode;
};

export function SettingsForm({ action, submit, title, description, children }: SettingsFormProps) {
    return (
        <FormSection title={title} description={description}>
            <Form action={action} method="put" noValidate onSuccess={() => router.flushAll()}>
                <FormFields>{children}</FormFields>
                <SubmitButton pendingLabel="Salvando" className="mt-2 h-11 w-full sm:w-auto">
                    {submit}
                </SubmitButton>
            </Form>
        </FormSection>
    );
}
