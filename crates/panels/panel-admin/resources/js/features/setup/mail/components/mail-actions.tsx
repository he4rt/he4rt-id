import { Form, router } from '@inertiajs/react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { mailUrls } from '../urls';

export function Redelivery({ id, mailer }: { id: number; mailer: string }) {
    return (
        <Card className="ds-panel-padding min-w-0 gap-2 border border-border shadow-none">
            <Typography.Heading level={2}>Reenviar cópia</Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                {mailer === 'log'
                    ? 'O transporte local registra a cópia no log. Nenhum e-mail será enviado.'
                    : 'A cópia inclui os anexos e vai apenas para o endereço informado, sem CC ou CCO.'}
            </Typography.Paragraph>
            <Form
                action={mailUrls.resend(id)}
                method="post"
                noValidate
                resetOnSuccess
                options={{ preserveScroll: true }}
                onSuccess={() => router.flushAll()}
            >
                <FormFields>
                    <TextInput
                        name="recipient"
                        label="Destinatário da cópia"
                        type="email"
                        autoComplete="off"
                        maxLength={255}
                        isRequired
                    />
                    <SubmitButton variant="secondary">Reenviar cópia</SubmitButton>
                </FormFields>
            </Form>
        </Card>
    );
}

export function SyncContent({ id }: { id: number }) {
    return (
        <Card className="ds-panel-padding min-w-0 gap-3 border border-border shadow-none">
            <Typography.Heading level={2}>Conteúdo pendente</Typography.Heading>
            <Typography.Paragraph color="muted" size="sm">
                O provedor ainda não retornou o conteúdo. Se a espera continuar, confira a fila e tente novamente.
            </Typography.Paragraph>
            <Form
                action={mailUrls.sync(id)}
                method="post"
                options={{ preserveScroll: true }}
                onSuccess={() => router.flushAll()}
            >
                <SubmitButton variant="secondary">Sincronizar conteúdo</SubmitButton>
            </Form>
        </Card>
    );
}

export function SyncAttachments({ id }: { id: number }) {
    return (
        <Form
            action={mailUrls.sync(id)}
            method="post"
            options={{ preserveScroll: true }}
            onSuccess={() => router.flushAll()}
        >
            <SubmitButton variant="secondary">Sincronizar anexos pendentes</SubmitButton>
        </Form>
    );
}
