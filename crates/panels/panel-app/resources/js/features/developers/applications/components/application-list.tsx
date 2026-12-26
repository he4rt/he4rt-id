import { Link } from '@inertiajs/react';
import { Boxes, ChevronRight, Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { StatusAlert } from '@/components/feedback/status-alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { useRefresh } from '../hooks/use-refresh';
import { environmentLabels } from '../labels';
import type { Application, ApplicationsPage } from '../types';
import { urls } from '../urls';
import { ApplicationFilters, type EnvironmentFilter } from './application-filters';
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

function ApplicationRow({ app }: { app: Application }) {
    const { host } = new URL(app.callback);
    return (
        <li data-client-id={app.clientId}>
            <Link
                href={urls.show(app.id)}
                prefetch
                className="flex min-w-0 items-center gap-3 px-5 py-4 transition-colors hover:bg-default/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:gap-5 sm:px-6"
            >
                <div className="min-w-0 flex-1">
                    <Typography.Heading level={3} truncate title={app.name}>
                        {app.name}
                    </Typography.Heading>
                    <Typography.Paragraph size="sm" color="muted" truncate title={app.project}>
                        {environmentLabels[app.environment]} · {app.project}
                    </Typography.Paragraph>
                </div>
                <Typography.Paragraph
                    size="sm"
                    color="muted"
                    truncate
                    title={app.callback}
                    className="hidden w-56 shrink-0 md:block lg:w-80"
                >
                    {host}
                </Typography.Paragraph>
                <div className="flex shrink-0 justify-end sm:w-32">
                    <ApplicationStatus app={app} />
                </div>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Link>
        </li>
    );
}

export function ApplicationList({ applications, limit }: Pick<ApplicationsPage, 'applications' | 'limit'>) {
    const [environment, setEnvironment] = useState<EnvironmentFilter>('all');
    const [search, setSearch] = useState('');
    const { pending, stale, refresh } = useRefresh(urls.index(), ['applications', 'limit']);
    const term = normalize(search);
    const visible = applications.filter(
        (app) =>
            (environment === 'all' || app.environment === environment) &&
            [app.name, app.project, app.clientId, new URL(app.callback).host].some((value) =>
                normalize(value).includes(term),
            ),
    );

    function resetFilters() {
        setEnvironment('all');
        setSearch('');
    }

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
                />
            )}
            {visible.length > 0 ? (
                <Card className="min-w-0 overflow-hidden border border-border p-0 shadow-none">
                    <ul className="min-w-0 divide-y divide-border">
                        {visible.map((app) => (
                            <ApplicationRow key={app.id} app={app} />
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
                            action={<CreateLink />}
                        />
                    )}
                </Card>
            )}
        </section>
    );
}
