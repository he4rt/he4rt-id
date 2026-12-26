import { Link, useRemember } from '@inertiajs/react';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { StatusBadge, type StatusBadgeProps } from '@/components/data-display/status-badge';
import { Link as NativeLink } from '@/components/ui/link';
import { Disclosure } from '@/components/ui/disclosure';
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

const tones: Record<string, StatusBadgeProps['status']> = {
    pending: 'warning',
    active: 'success',
    rejected: 'danger',
    disabled: 'default',
};

function context(app: Application) {
    return ` ${app.name}, ${app.environment.label}, cadastro #${app.id}`;
}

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
                    <span className="sr-only">{context(app)}</span>
                </Button>
            }
            title={label + ' ' + app.name + '?'}
            description={[
                'Cadastro #' + app.id + ' · ' + app.environment.label + ' · ' + app.project,
                'Client ID ' + app.clientId,
                detail,
                app.callback,
                app.publisher ? `Publicador #${app.publisher.id} · ${app.publisher.name}` : 'Publicador indisponível',
                app.owner,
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
    const [expanded, setExpanded] = useRemember<number[]>([], 'admin.clients.expanded');

    return (
        <ul className="min-w-0 divide-y divide-border">
            {directory.rows.map((app) => (
                <li key={app.id} className="min-w-0 py-3">
                    <Disclosure
                        isExpanded={expanded.includes(app.id)}
                        onExpandedChange={(open) =>
                            setExpanded(open ? [...expanded, app.id] : expanded.filter((id) => id !== app.id))
                        }
                    >
                        <div className="grid min-w-0 items-center gap-x-4 gap-y-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                            <div className="min-w-0">
                                <Typography.Heading level={2} title={app.name} className="line-clamp-2 wrap-anywhere">
                                    {app.name}
                                </Typography.Heading>
                                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                                    #{app.id} · {app.environment.label}
                                    <StatusBadge status={tones[app.status.value] ?? 'default'}>
                                        {app.status.label}
                                    </StatusBadge>
                                </div>
                            </div>
                            <div className="min-w-0 text-sm">
                                <Typography.Paragraph size="sm" weight="medium" className="wrap-anywhere">
                                    <span className="text-muted">Retorno </span>
                                    {URL.canParse(app.callback) ? new URL(app.callback).host : 'Confira a URL completa'}
                                </Typography.Paragraph>
                                {app.publisher ? (
                                    <Link
                                        prefetch
                                        href={urls.section('accounts', { search: String(app.publisher.id) })}
                                        className="inline-flex min-h-11 max-w-full items-center gap-1 text-accent underline underline-offset-4"
                                    >
                                        <span className="shrink-0">Publicador #{app.publisher.id}</span>
                                        <span className="truncate" title={app.publisher.name}>
                                            {app.publisher.name}
                                        </span>
                                    </Link>
                                ) : (
                                    <span className="inline-flex min-h-11 items-center text-muted">
                                        Publicador indisponível
                                    </span>
                                )}
                            </div>
                            <Disclosure.Heading>
                                <Disclosure.Trigger className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-default px-3 text-sm font-medium text-foreground hover:bg-default/70">
                                    Conferir cadastro<span className="sr-only">{context(app)}</span>
                                    <Disclosure.Indicator />
                                </Disclosure.Trigger>
                            </Disclosure.Heading>
                        </div>
                        <Disclosure.Content>
                            <Disclosure.Body className="min-w-0 px-1 pt-3 pb-1">
                                <dl className="grid gap-3 rounded-xl bg-background p-4 text-sm wrap-anywhere sm:grid-cols-2">
                                    <div>
                                        <dt className="text-muted">Projeto</dt>
                                        <dd>{app.project || 'Sem projeto'}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted">Client ID</dt>
                                        <dd>{app.clientId}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted">Identificador do publicador</dt>
                                        <dd>{app.owner}</dd>
                                    </div>
                                    <div>
                                        <dt className="text-muted">URL de retorno</dt>
                                        <dd>{app.callback}</dd>
                                    </div>
                                </dl>
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap gap-x-5 text-sm font-medium text-accent">
                                        <Link
                                            prefetch
                                            href={urls.section('activity', { filters: { client: app.clientId } })}
                                            className="inline-flex min-h-11 items-center hover:underline"
                                        >
                                            Ver histórico<span className="sr-only">{context(app)}</span>
                                        </Link>
                                        <Link
                                            prefetch
                                            href={urls.section('audit', { filters: { target: app.clientId } })}
                                            className="inline-flex min-h-11 items-center hover:underline"
                                        >
                                            Ver auditoria<span className="sr-only">{context(app)}</span>
                                        </Link>
                                        <NativeLink href={urls.registration()} className="min-h-11 text-sm">
                                            Guia de retorno <NativeLink.Icon />
                                        </NativeLink>
                                    </div>
                                    {app.status.value === 'pending' && (
                                        <div className="flex flex-wrap gap-2">
                                            <Review decision="reject" app={app} directory={directory} />
                                            <Review decision="approve" app={app} directory={directory} />
                                        </div>
                                    )}
                                    {app.status.value === 'active' && (
                                        <Review decision="disable" app={app} directory={directory} />
                                    )}
                                </div>
                            </Disclosure.Body>
                        </Disclosure.Content>
                    </Disclosure>
                </li>
            ))}
        </ul>
    );
}
