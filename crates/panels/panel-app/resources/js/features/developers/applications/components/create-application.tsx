import { Form, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { FieldFeedback } from '@/components/forms/field-feedback';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { RadioGroup } from '@/components/ui/radio-group';
import { Typography } from '@/components/ui/typography';
import { urls } from '../urls';

export function CreateApplication({ count }: { count: number }) {
    return (
        <Card className="min-w-0 gap-4 border border-border p-5 shadow-none sm:p-6">
            <Card.Header className="flex-row flex-wrap items-center justify-between gap-2">
                <Typography.Heading level={2} className="flex items-center gap-2">
                    <Plus aria-hidden="true" className="size-5 text-accent" /> Nova aplicação
                </Typography.Heading>
                <Typography.Paragraph size="xs" color="muted" className="tabular-nums">
                    {count} de 20
                </Typography.Paragraph>
            </Card.Header>
            {count >= 20 ? (
                <StatusAlert status="warning">
                    Você atingiu o limite de 20 aplicações deste piloto. Cadastros desativados também contam.
                </StatusAlert>
            ) : (
                <Form method="post" action={urls.index()} noValidate resetOnSuccess onSuccess={() => router.flushAll()}>
                    {({ errors, processing }) => (
                        <>
                            <FormFields>
                                <TextInput
                                    name="name"
                                    label="Nome da aplicação"
                                    placeholder="Clube de projetos"
                                    isRequired
                                    maxLength={60}
                                />
                                <TextInput
                                    name="project"
                                    label="Projeto (opcional)"
                                    placeholder="Mesmo nome da aplicação"
                                    hint="Use o mesmo projeto para teste e produção."
                                    maxLength={60}
                                />
                                <RadioGroup
                                    className="mt-4"
                                    name="environment"
                                    defaultValue="sandbox"
                                    isReadOnly={processing}
                                    isRequired
                                    isInvalid={Boolean(errors.environment)}
                                    validationBehavior="aria"
                                >
                                    <Label>Ambiente</Label>
                                    <div className="flex flex-wrap items-center gap-x-6">
                                        <Radio value="sandbox" className="min-h-11">
                                            <Radio.Content>
                                                <Radio.Control>
                                                    <Radio.Indicator />
                                                </Radio.Control>
                                                Teste
                                            </Radio.Content>
                                        </Radio>
                                        <Radio value="production" className="min-h-11">
                                            <Radio.Content>
                                                <Radio.Control>
                                                    <Radio.Indicator />
                                                </Radio.Control>
                                                Produção
                                            </Radio.Content>
                                        </Radio>
                                    </div>
                                    <FieldFeedback
                                        error={errors.environment}
                                        hint="Um cadastro por ambiente. Teste e Produção usam o mesmo emissor local."
                                    />
                                </RadioGroup>
                                <div className="mt-4">
                                    <TextInput
                                        name="callback"
                                        label="URL de retorno HTTPS"
                                        type="url"
                                        placeholder="https://clube.localhost:19990/callback"
                                        isRequired
                                        maxLength={500}
                                        hint="Use o endereço exato, sem parâmetros ou fragmento."
                                    />
                                </div>
                            </FormFields>
                            <SubmitButton fullWidth className="mt-5 min-h-12" pendingLabel="Cadastrando">
                                Cadastrar aplicação
                            </SubmitButton>
                        </>
                    )}
                </Form>
            )}
        </Card>
    );
}
