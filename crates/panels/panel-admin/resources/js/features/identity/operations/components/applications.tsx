import { Link } from '@inertiajs/react';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import type { Application, Directory } from '../types';
import { urls } from '../urls';

const decisions = {
    approve: {
        label: 'Aprovar',
        detail: 'Confirme que o publicador controla o domínio. A aprovação libera o login pelo endereço abaixo.',
    },
    reject: { label: 'Recusar', detail: 'O publicador perderá a possibilidade de ativar este cadastro.' },
    disable: {
        label: 'Desativar',
        detail: 'Novos logins serão bloqueados e as autorizações desta aplicação serão retiradas.',
    },
};

function Review({
    app,
    decision,
    directory,
}: {
    app: Application;
    decision: keyof typeof decisions;
    directory: Directory<Application>;
}) {
    const { label, detail } = decisions[decision];
    return (
        <ConfirmVisit
            trigger={
                <Button className="min-h-11 rounded-xl" variant={decision === 'approve' ? 'primary' : 'outline'}>
                    {label}
                </Button>
            }
            title={label + ' ' + app.name + '?'}
            description={[
                app.environment.label + ' · ' + app.project,
                detail,
                app.callback,
                'Publicador ' + app.owner,
            ].join('\n\n')}
            confirmLabel={label + ' aplicação'}
            method="post"
            action={urls.review(app.id, directory)}
            data={{ confirmed: 1, decision }}
            destructive={decision !== 'approve'}
        />
    );
}

export function Applications({ directory }: { directory: Directory<Application> }) {
    return (
        <ul className="min-w-0 divide-y divide-border">
            {directory.rows.map((app) => (
                <li key={app.id} className="min-w-0 space-y-3 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                            <Typography.Heading level={2} title={app.name} className="line-clamp-2 wrap-anywhere">
                                {app.name}
                            </Typography.Heading>
                            <Typography.Paragraph size="sm" color="muted" className="wrap-anywhere">
                                {app.environment.label} · {app.project || app.clientId}
                            </Typography.Paragraph>
                        </div>
                        <Chip
                            size="sm"
                            color={
                                app.status.value === 'pending'
                                    ? 'warning'
                                    : app.status.value === 'active'
                                      ? 'success'
                                      : 'default'
                            }
                        >
                            {app.status.label}
                        </Chip>
                    </div>
                    <dl className="grid gap-3 rounded-xl bg-background p-4 text-sm sm:grid-cols-2">
                        <div className="min-w-0">
                            <dt className="text-muted">Client ID</dt>
                            <dd className="wrap-anywhere">{app.clientId}</dd>
                        </div>
                        <div className="min-w-0">
                            <dt className="text-muted">Publicador</dt>
                            <dd className="wrap-anywhere">{app.owner}</dd>
                        </div>
                        <div className="min-w-0 sm:col-span-2">
                            <dt className="text-muted">URL de retorno</dt>
                            <dd className="wrap-anywhere">{app.callback}</dd>
                        </div>
                    </dl>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-x-5 text-sm font-medium text-accent">
                            <Link
                                prefetch
                                href={urls.section('activity', app.clientId)}
                                className="inline-flex min-h-11 items-center hover:underline"
                            >
                                Ver acessos
                            </Link>
                            <Link
                                prefetch
                                href={urls.section('audit', app.clientId)}
                                className="inline-flex min-h-11 items-center hover:underline"
                            >
                                Ver auditoria
                            </Link>
                        </div>
                        {app.cleanup && (
                            <Typography.Paragraph size="sm" color="muted">
                                Aguardando a confirmação do emissor para a retirada dos acessos.
                            </Typography.Paragraph>
                        )}
                        {app.status.value === 'pending' && (
                            <div className="flex flex-wrap justify-end gap-2">
                                <Review decision="reject" app={app} directory={directory} />
                                <Review decision="approve" app={app} directory={directory} />
                            </div>
                        )}
                        {app.status.value === 'active' && (
                            <div className="flex justify-end">
                                <Review decision="disable" app={app} directory={directory} />
                            </div>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
