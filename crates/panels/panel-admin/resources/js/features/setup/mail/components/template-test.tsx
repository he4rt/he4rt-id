import { Form, router } from '@inertiajs/react';
import { Send } from 'lucide-react';
import { useState } from 'react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Typography } from '@/components/ui/typography';
import type { TemplatesProps } from '../types';
import { mailUrls } from '../urls';
import { RecipientField } from './recipient-field';

type TemplateTestProps = Pick<TemplatesProps, 'selected' | 'mailer' | 'recipient'> & { subject: string };

export function TemplateTest({ selected, subject, mailer, recipient }: TemplateTestProps) {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const log = mailer === 'log';

    return (
        <Modal isOpen={open} onOpenChange={setOpen}>
            <Button className="min-h-11 max-sm:w-full">
                <Send aria-hidden="true" className="size-4" />
                Enviar teste
            </Button>
            <Modal.Backdrop isDismissable={!pending} isKeyboardDismissDisabled={pending}>
                <Modal.Container>
                    <Modal.Dialog className="max-h-[90dvh] max-w-md">
                        <Modal.Header className="mb-4">
                            <Modal.Heading className="text-lg font-semibold">Enviar modelo de teste</Modal.Heading>
                        </Modal.Header>
                        <Form
                            action={mailUrls.templateTests()}
                            method="post"
                            transform={(data) => ({ ...data, template: selected })}
                            noValidate
                            className="flex min-h-0 flex-col"
                            options={{ preserveScroll: true }}
                            onStart={() => setPending(true)}
                            onFinish={() => setPending(false)}
                            onSuccess={() => {
                                router.flushAll();
                                setOpen(false);
                            }}
                        >
                            {({ errors, processing }) => (
                                <>
                                    <Modal.Body className="grid min-w-0 gap-4 overflow-y-auto">
                                        <div className="grid min-w-0 gap-1">
                                            <Typography.Paragraph size="sm" className="font-semibold wrap-anywhere">
                                                [Teste] {subject}
                                            </Typography.Paragraph>
                                            <Typography.Paragraph size="sm" color="muted">
                                                A mensagem usa os dados de exemplo da prévia. Links de recuperação e
                                                verificação são fictícios.
                                            </Typography.Paragraph>
                                        </div>
                                        <FormFields>
                                            <RecipientField recipient={recipient} />
                                        </FormFields>
                                        {errors.template && (
                                            <StatusAlert status="danger">{errors.template}</StatusAlert>
                                        )}
                                        <Typography.Paragraph size="sm" color="muted" className="wrap-anywhere">
                                            {log
                                                ? 'O modo log registra o teste sem enviar e-mail.'
                                                : `O transporte ${mailer} enviará um e-mail real apenas para este endereço.`}
                                        </Typography.Paragraph>
                                    </Modal.Body>
                                    <Modal.Footer>
                                        <Button
                                            type="button"
                                            slot="close"
                                            variant="tertiary"
                                            isDisabled={processing}
                                            className="min-h-11"
                                        >
                                            Cancelar
                                        </Button>
                                        <SubmitButton
                                            icon={<Send aria-hidden="true" className="size-4" />}
                                            className="min-h-11"
                                        >
                                            {log ? 'Registrar teste' : 'Enviar teste'}
                                        </SubmitButton>
                                    </Modal.Footer>
                                </>
                            )}
                        </Form>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </Modal>
    );
}
