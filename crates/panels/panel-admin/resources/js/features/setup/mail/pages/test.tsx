import { Form, router } from '@inertiajs/react';
import { FieldFeedback } from '@/components/forms/field-feedback';
import { FormFields } from '@/components/forms/form-fields';
import { FormSection } from '@/components/forms/form-section';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { PageHeader } from '@/components/layouts/page-header';
import { ErrorMessage } from '@/components/ui/error-message';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { BackToMail } from '../components/back-to-mail';
import type { TestMailProps } from '../types';
import { mailUrls } from '../urls';

export default function TestMail({ recipient, mailer }: TestMailProps) {
    return (
        <div className="grid min-w-0 gap-6">
            <PageHeader title="Enviar e-mail de teste" actions={<BackToMail />} />
            <FormSection
                title="Mensagem de teste"
                description={
                    mailer === 'log'
                        ? 'O transporte local grava a mensagem no log. Nenhum e-mail será enviado ao destinatário.'
                        : `O envio usa o transporte ${mailer}. A mensagem aparecerá no histórico após o primeiro evento do provedor.`
                }
            >
                <Form action={mailUrls.test()} method="post" noValidate onSuccess={() => router.flushAll()}>
                    {({ errors, processing, clearErrors }) => (
                        <FormFields>
                            <div className="grid min-w-0 gap-3">
                                <TextInput
                                    name="recipient"
                                    label="Destinatário"
                                    type="email"
                                    defaultValue={recipient}
                                    maxLength={255}
                                    isRequired
                                />
                                <TextInput
                                    name="subject"
                                    label="Assunto"
                                    defaultValue="Teste de entrega"
                                    maxLength={200}
                                    isRequired
                                />
                                <TextField
                                    name="body"
                                    variant="secondary"
                                    isRequired
                                    validationBehavior="aria"
                                    isReadOnly={processing}
                                    isInvalid={Boolean(errors.body)}
                                    onChange={() => clearErrors('body')}
                                    maxLength={10000}
                                    defaultValue="Esta mensagem confirma que o envio de e-mails está funcionando."
                                >
                                    <Label>Mensagem</Label>
                                    <TextArea rows={4} className="text-base" />
                                    <FieldFeedback error={errors.body} />
                                </TextField>
                                <div className="grid min-w-0 gap-2">
                                    <Label htmlFor="attachment">Anexo opcional</Label>
                                    <Input
                                        id="attachment"
                                        name="attachment"
                                        type="file"
                                        accept=".pdf,.png,.jpeg,.jpg"
                                        aria-describedby="file-feedback"
                                        aria-invalid={Boolean(errors.attachment)}
                                        disabled={processing}
                                        onChange={() => clearErrors('attachment')}
                                        className="min-h-11 w-full min-w-0 text-base md:text-sm"
                                    />
                                    <div id="file-feedback" className="min-h-5" aria-live="polite">
                                        {errors.attachment ? (
                                            <ErrorMessage>{errors.attachment}</ErrorMessage>
                                        ) : (
                                            <FieldFeedback hint="PDF, PNG ou JPEG de até 2 MB." />
                                        )}
                                    </div>
                                </div>
                                <SubmitButton className="justify-self-start">Enviar teste</SubmitButton>
                            </div>
                        </FormFields>
                    )}
                </Form>
            </FormSection>
        </div>
    );
}
TestMail.layout = [AdminLayout];
