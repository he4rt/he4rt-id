import { Link } from '@inertiajs/react';
import { Boxes, ChevronRight, Plus, SearchX } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { StatusAlert } from '@/components/feedback/status-alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { GuideLink } from '../../../../components/guide-link';
import { panelUrls } from '../../../../lib/urls';
import { rememberOrigin } from '@/hooks/use-list-origin';
import { useApplicationList } from '../hooks/use-application-list';
import { useRefresh } from '../hooks/use-refresh';
import { environmentLabels } from '../labels';
import type { Application, ApplicationsPage } from '../types';
import { urls } from '../urls';
import { ApplicationFilters } from './application-filters';
import { ApplicationLimit } from './application-limit';
import { ApplicationStatus } from './application-status';

function normalize(value: string) {
    return value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
}

function CreateLink() {
    return (
        <Link href={urls.create()} prefetch className={buttonVariants({ className: 'min-h-11' })}>
            <Plus aria-hidden="true" className="size-4" /> Nova aplicação
        </Link>
    );
}

function ApplicationRow({ app, rememberItem }: { app: Application; rememberItem: (id: number) => void }) {
    const { host } = new URL(app.callback);
    return (
        <li data-client-id={app.clientId}>
            <Link
                id={`application-${app.id}`}
                href={urls.show(app.id)}
                onBefore={() => rememberItem(app.id)}
                onSuccess={rememberOrigin('applications/show')}
                prefetch
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-5 py-4 transition-colors hover:bg-default/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:gap-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto_auto]"
            >
                <div className="grid min-w-0 gap-2 wrap-anywhere lg:grid-cols-2 lg:items-center lg:gap-4">
                    <div className="min-w-0">
                        <Typography.Heading level={3} title={app.name}>
                            {app.name}
                        </Typography.Heading>
                        <Typography.Paragraph size="sm" color="muted" title={app.project}>
                            {environmentLabels[app.environment]} · {app.project}
                        </Typography.Paragraph>
                    </div>
                    <div className="min-w-0">
                        <Typography.Paragraph size="sm" title={app.callback}>
                            {host}
                        </Typography.Paragraph>
                        <Typography.Paragraph size="xs" color="muted" className="font-mono">
                            <span className="sr-only">Client ID </span>
                            {app.clientId}
                        </Typography.Paragraph>
                    </div>
                </div>
                <div className="md:flex md:w-32 md:justify-end">
                    <ApplicationStatus app={app} />
                </div>
                <ChevronRight
                    aria-hidden="true"
                    className="col-start-2 row-span-2 row-start-1 size-4 shrink-0 text-muted md:col-start-3 md:row-span-1"
                />
            </Link>
        </li>
    );
}

export function ApplicationList({ applications, limit }: Pick<ApplicationsPage, 'applications' | 'limit'>) {
    const { environment, setEnvironment, search, setSearch, resetFilters, rememberItem } = useApplicationList();
    const { pending, stale, refresh } = useRefresh(urls.index(), ['applications', 'limit']);
    const term = normalize(search);
    const visible = applications.filter(
        (app) =>
            (environment === 'all' || app.environment === environment) &&
            [app.name, app.project, app.clientId, new URL(app.callback).host].some((value) =>
                normalize(value).includes(term),
            ),
    );

    return (
        <section aria-label="Aplicações" className="grid min-w-0 grid-cols-1 gap-4">
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-3">
                    <Typography.Heading level={2}>Minhas aplicações</Typography.Heading>
                    <Typography.Paragraph size="xs" color="muted" className="tabular-nums">
                        {applications.length} de {limit}
                    </Typography.Paragraph>
                </div>
                {applications.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        <Button onPress={refresh} variant="outline" className="min-h-11" isDisabled={pending}>
                            Atualizar
                        </Button>
                        {applications.length < limit && <CreateLink />}
                    </div>
                )}
            </div>
            {applications.length >= limit && <ApplicationLimit limit={limit} />}
            {stale && (
                <StatusAlert status="warning" title="Dados desatualizados">
                    A consulta falhou. Mantivemos a última lista disponível. Confira sua conexão e selecione Atualizar
                    para tentar de novo.
                </StatusAlert>
            )}
            {applications.length > 1 && (
                <ApplicationFilters
                    search={search}
                    onSearch={setSearch}
                    environment={environment}
                    onEnvironment={setEnvironment}
                    total={visible.length}
                    onReset={resetFilters}
                />
            )}
            {visible.length > 0 ? (
                <Card className="min-w-0 overflow-hidden border border-border p-0 shadow-none">
                    <ul className="min-w-0 divide-y divide-border">
                        {visible.map((app) => (
                            <ApplicationRow key={app.id} app={app} rememberItem={rememberItem} />
                        ))}
                    </ul>
                </Card>
            ) : (
                <Card className="min-w-0 border border-dashed border-border bg-surface/60 shadow-none">
                    {applications.length ? (
                        <EmptyState
                            icon={SearchX}
                            title="Nenhum resultado"
                            description="Tente outro nome ou consulte todos os ambientes."
                            action={
                                <Button variant="secondary" onPress={resetFilters} className="min-h-11">
                                    Limpar filtros
                                </Button>
                            }
                        />
                    ) : (
                        <EmptyState
                            icon={Boxes}
                            title="Nenhuma aplicação ainda"
                            description="Cadastre seu primeiro projeto no ambiente de teste e entre com o He4rt ID na hora, sem aprovação."
                            action={
                                <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
                                    <CreateLink />
                                    <GuideLink href={panelUrls.firstLogin()}>Fazer o primeiro login</GuideLink>
                                </div>
                            }
                        />
                    )}
                </Card>
            )}
        </section>
    );
}
