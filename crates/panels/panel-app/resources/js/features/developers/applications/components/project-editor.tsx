import { Form, Link, router } from '@inertiajs/react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { Disclosure } from '@/components/ui/disclosure';
import { Typography } from '@/components/ui/typography';
import { CopyValue } from '../../../../components/copy-value';
import { DisclosureHeading } from '../../../../components/disclosure-heading';
import { panelUrls } from '../../../../lib/urls';
import { useCredentials } from '../hooks/use-credentials';
import type { Application } from '../types';
import { urls } from '../urls';
import { ProjectFields } from './project-fields';

export function ProjectEditor({ app, issuer }: { app: Application; issuer: string }) {
    const credentials = useCredentials();
    const path = panelUrls.publicApp(app.clientId);
    return (
        <>
            <Disclosure>
                <DisclosureHeading>Sobre o projeto</DisclosureHeading>
                <Disclosure.Content>
                    <Disclosure.Body className="min-w-0 px-1 pt-4 pb-1">
                        <Form
                            action={urls.profile(app.id)}
                            method="put"
                            noValidate
                            options={{ preserveScroll: true }}
                            onSuccess={() => router.flushAll()}
                        >
                            {({ recentlySuccessful }) => (
                                <>
                                    <FormFields>
                                        <ProjectFields app={app} />
                                    </FormFields>
                                    <div className="mt-5 flex flex-wrap items-center gap-3">
                                        <SubmitButton
                                            className="min-h-11"
                                            isDisabled={Boolean(credentials)}
                                            pendingLabel="Salvando"
                                        >
                                            Salvar projeto
                                        </SubmitButton>
                                        <span className="text-sm text-muted" role="status">
                                            {credentials
                                                ? 'Confirme que salvou as credenciais antes de editar.'
                                                : recentlySuccessful && 'Projeto salvo.'}
                                        </span>
                                    </div>
                                </>
                            )}
                        </Form>
                    </Disclosure.Body>
                </Disclosure.Content>
            </Disclosure>
            {app.published &&
                (app.status === 'active' ? (
                    <div className="min-w-0">
                        <CopyValue label="Página pública" value={new URL(path, issuer).href} />
                        <Link
                            prefetch
                            href={path}
                            className="inline-flex min-h-11 items-center text-sm text-accent hover:underline"
                        >
                            Ver página pública
                        </Link>
                    </div>
                ) : (
                    <Typography.Paragraph size="sm" color="muted">
                        A página ficará pública após a aprovação do app.
                    </Typography.Paragraph>
                ))}
        </>
    );
}
