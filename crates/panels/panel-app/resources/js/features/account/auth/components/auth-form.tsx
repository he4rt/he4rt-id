import { Button, Spinner } from '@heroui/react';
import { Form, router } from '@inertiajs/react';
import { type ReactNode, useEffect, useRef } from 'react';

type AuthFormProps = {
    action: string;
    submit: string;
    children: ReactNode;
};

export function AuthForm({ action, submit, children }: AuthFormProps) {
    return (
        <Form action={action} method="post" noValidate onSuccess={() => router.flushAll()}>
            {({ processing, hasErrors }) => (
                <>
                    <FormFields focusError={!processing && hasErrors}>{children}</FormFields>
                    <Button
                        type="submit"
                        fullWidth
                        size="lg"
                        isDisabled={processing}
                        isPending={processing}
                        className="account-submit mt-1 h-12"
                    >
                        {submit}
                        {processing ? (
                            <Spinner color="current" size="sm" aria-label="Enviando" />
                        ) : (
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="account-arrow size-4"
                            >
                                <path d="M4 12h16m-6-6 6 6-6 6" />
                            </svg>
                        )}
                    </Button>
                </>
            )}
        </Form>
    );
}

function FormFields({ children, focusError }: { children: ReactNode; focusError: boolean }) {
    const fields = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (focusError) fields.current?.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus();
    }, [focusError]);

    return <div ref={fields}>{children}</div>;
}
