import { FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { CopyValue } from '../../../../components/copy-value';
import { useCredentials } from '../hooks/use-credentials';
import { useRefresh } from '../hooks/use-refresh';
import { environmentLabels } from '../labels';
import type { ApplicationPage } from '../types';
import { urls } from '../urls';
import { ApplicationActions } from './application-actions';
import { ApplicationStatus } from './application-status';
import { ClientSettings } from './integration-guide';
import { Playground } from './playground';
import { ProjectEditor } from './project-editor';
import { GuideLink } from '../../../../components/guide-link';

export function ApplicationDetails({ application: app, issuer }: Pick<ApplicationPage, 'application' | 'issuer'>) {
    const [testing, setTesting] = useState(false);
    const { pending, stale, refresh } = useRefresh(urls.show(app.id), ['application', 'activity']);
    // Um reload parcial descarta o flash e, com ele, o segredo que só aparece uma vez.
    const secretOnScreen = useCredentials() !== undefined;
    const closed = app.status === 'disabled' || app.status === 'rejected';
    const manageable = app.status === 'pending' || app.status === 'active';

    return (
        <section
            id="application"
            tabIndex={-1}
            aria-label="Cadastro"
            className="min-w-0 scroll-mt-4 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
            <Card className="min-w-0 gap-4 border border-border p-5 shadow-none sm:p-6">
                <Card.Header className="flex-row flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 basis-44">
                        <div className="flex flex-wrap items-center gap-2">
                            <Typography.Heading level={2}>Cadastro</Typography.Heading>
                            <ApplicationStatus app={app} />
                        </div>
                        <Typography.Paragraph size="sm" color="muted" className="mt-1 wrap-anywhere">
                            {environmentLabels[app.environment]} · {app.project}
                        </Typography.Paragraph>
                    </div>
                    <Button
                        onPress={refresh}
                        variant="outline"
                        className="min-h-11"
                        isDisabled={pending || secretOnScreen}
                    >
                        Atualizar
                    </Button>
                </Card.Header>
                {stale && (
                    <StatusAlert status="warning" title="Dados desatualizados">
                        A consulta falhou. Mantivemos os últimos dados disponíveis. Confira sua conexão e selecione
                        Atualizar para tentar de novo.
                    </StatusAlert>
                )}
                {app.status === 'active' && app.environment === 'sandbox' && (
                    <div className="grid gap-1">
                        <StatusAlert status="warning" title="Ambiente de teste (sandbox)">
                            O login já funciona, sem aprovação. Quem entrar verá um aviso de que o app está em teste.
                            Para abrir o projeto à comunidade, cadastre a versão de Produção.
                        </StatusAlert>
                        <GuideLink href={urls.productionGuide()}>Registrar a versão de produção</GuideLink>
                    </div>
                )}
                {app.status === 'pending' && (
                    <div className="grid gap-1">
                        <Typography.Paragraph color="muted" size="sm">
                            A equipe do He4rt ID precisa aprovar o cadastro antes de liberar o login.
                        </Typography.Paragraph>
                        <GuideLink href={urls.reviewGuide()}>Entender quando o login será liberado</GuideLink>
                    </div>
                )}
                {closed && (
                    <Typography.Paragraph color="muted" size="sm">
                        Este cadastro está encerrado. Para tentar de novo, escolha outro projeto ou ambiente.
                        {app.environment === 'production' && ' Em produção, use também outra URL de retorno.'}
                    </Typography.Paragraph>
                )}
                <CopyValue label="Client ID" value={app.clientId} />
                <CopyValue label="URL de retorno" value={app.callback} />
                {manageable && <ClientSettings app={app} issuer={issuer} />}
                {manageable && <ProjectEditor app={app} issuer={issuer} />}
                {!stale &&
                    app.status === 'active' &&
                    (testing ? (
                        <Playground issuer={issuer} app={app} close={() => setTesting(false)} />
                    ) : (
                        <Button variant="outline" className="min-h-11 self-start" onPress={() => setTesting(true)}>
                            <FlaskConical aria-hidden="true" className="size-4" /> Testar autorização
                        </Button>
                    ))}
                {!stale && manageable && <ApplicationActions app={app} />}
            </Card>
        </section>
    );
}
