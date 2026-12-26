import { Form, router } from '@inertiajs/react';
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
import type { CreateApplicationPage } from '../types';
import { urls } from '../urls';
import { GuideLink } from '../../../../components/guide-link';
import { ApplicationLimit } from './application-limit';
import { ProjectFields } from './project-fields';

export function CreateApplication({
    count,
    limit,
    draft,
    draftUnavailable,
}: Pick<CreateApplicationPage, 'count' | 'limit' | 'draft' | 'draftUnavailable'>) {
    return (
        <Card className="min-w-0 gap-4 border border-border p-5 shadow-none sm:p-6">
            <Card.Header className="flex-row flex-wrap items-center justify-between gap-2">
                <Typography.Heading level={2}>Dados da aplicação</Typography.Heading>
                <Typography.Paragraph size="xs" color="muted" className="tabular-nums">
                    {count} de {limit}
                </Typography.Paragraph>
            </Card.Header>
            {count < limit && (draft || draftUnavailable) && (
                <div className="grid min-w-0 gap-1">
                    <StatusAlert status="warning">
                        {draft
                            ? 'Seu agente preparou este cadastro. Confira a URL de retorno antes de continuar e mantenha o segredo no servidor do app.'
                            : 'Este rascunho não está disponível. Peça ao agente um novo link ou preencha os dados aqui.'}
                    </StatusAlert>
                    <GuideLink href={urls.draftGuide()}>Entender a validade de 15 minutos e a confirmação</GuideLink>
                </div>
            )}
            {count >= limit ? (
                <ApplicationLimit limit={limit} />
            ) : (
                <Form method="post" action={urls.index()} noValidate onSuccess={() => router.flushAll()}>
                    {({ errors, processing }) => (
                        <>
                            <FormFields>
                                <TextInput
                                    name="name"
                                    defaultValue={draft?.name}
                                    label="Nome da aplicação"
                                    placeholder="Clube de projetos"
                                    isRequired
                                    maxLength={60}
                                />
                                <TextInput
                                    name="project"
                                    defaultValue={draft?.project ?? ''}
                                    label="Projeto (opcional)"
                                    placeholder="Mesmo nome da aplicação"
                                    hint="Se ficar em branco, usaremos o nome da aplicação. Use o mesmo projeto em teste e produção."
                                    maxLength={60}
                                />
                                <RadioGroup
                                    className="mt-4"
                                    name="environment"
                                    defaultValue={draft?.environment ?? 'sandbox'}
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
                                        hint="Em teste, o login funciona na hora, com um aviso para quem entra. Produção exige HTTPS e passa pela aprovação da equipe."
                                    />
                                </RadioGroup>
                                <GuideLink href={urls.environmentGuide()}>Entender o cadastro por ambiente</GuideLink>
                                <div className="mt-4">
                                    <TextInput
                                        name="callback"
                                        defaultValue={draft?.callback}
                                        label="URL de retorno"
                                        type="url"
                                        placeholder="https://clube.example.com/callback"
                                        isRequired
                                        maxLength={500}
                                        hint="Use o endereço HTTPS exato, sem parâmetros ou fragmento. No ambiente de teste, localhost, 127.0.0.1 e domínios .test também valem com HTTP."
                                    />
                                    <GuideLink href={urls.callbackGuide()}>
                                        Ver exemplos com localhost e HTTPS
                                    </GuideLink>
                                </div>
                                <Typography.Heading level={3} className="mt-4 mb-2 border-t border-border pt-5">
                                    Sobre o projeto
                                </Typography.Heading>
                                <ProjectFields />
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
