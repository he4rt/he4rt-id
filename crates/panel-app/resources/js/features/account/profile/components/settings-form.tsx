import { Button, Card, Spinner } from '@heroui/react';
import { Form, router } from '@inertiajs/react';
import type { ReactNode } from 'react';

type SettingsFormProps = {
    action: string;
    submit: string;
    title: string;
    description: string;
    children: ReactNode;
};

export function SettingsForm({ action, submit, title, description, children }: SettingsFormProps) {
    return (
        <Card className="gap-6 border border-border p-5 shadow-none sm:p-8 xl:grid xl:grid-cols-[1fr_1.45fr] xl:gap-12">
            <Card.Header className="gap-1.5">
                <Card.Title className="text-lg font-semibold tracking-tight">{title}</Card.Title>
                <Card.Description className="text-sm leading-relaxed text-foreground/70">
                    {description}
                </Card.Description>
            </Card.Header>
            <Card.Content>
                <Form action={action} method="put" noValidate onSuccess={() => router.flushAll()}>
                    {({ processing }) => (
                        <>
                            {children}
                            <Button
                                type="submit"
                                isPending={processing}
                                isDisabled={processing}
                                className="mt-2 h-11 w-full sm:w-auto sm:px-8"
                            >
                                {submit}
                                {processing && (
                                    <Spinner
                                        size="sm"
                                        color="current"
                                        aria-label="Salvando"
                                        className="absolute end-2"
                                    />
                                )}
                            </Button>
                        </>
                    )}
                </Form>
            </Card.Content>
        </Card>
    );
}
