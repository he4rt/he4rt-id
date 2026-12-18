import { Form, router } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';

type AuthFormProps = {
    action: string;
    submit: string;
    children: ReactNode;
};

export function AuthForm({ action, submit, children }: AuthFormProps) {
    return (
        <Form action={action} method="post" noValidate onSuccess={() => router.flushAll()}>
            <FormFields>{children}</FormFields>
            <SubmitButton
                fullWidth
                size="lg"
                className="account-submit mt-1 h-12"
                icon={<ArrowRight aria-hidden="true" className="account-arrow size-4" />}
            >
                {submit}
            </SubmitButton>
        </Form>
    );
}
