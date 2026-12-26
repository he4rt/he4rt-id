import { Link } from '@inertiajs/react';
import { ProjectLinks } from '../../../../components/project-links';
import { panelUrls } from '../../../../lib/urls';
import { useRef, useState } from 'react';
import { LayoutGrid, SearchX, Link2, ShieldCheck } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';
import { SearchField } from '@/components/ui/search-field';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import { received } from '../lib/received';
import type { Grant, Activity } from '../types';
import { RevokeAccess } from './revoke-access';

const PREVIEW_LIMIT = 5;

const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
});

function normalize(text: string) {
    return text.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
}

export function Applications({ grants, activity }: { grants: Grant[]; activity: Activity[] }) {
    const [search, setSearch] = useState('');
    const [expanded, setExpanded] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const term = normalize(search);
    const matches = grants.filter((grant) => normalize(grant.name + ' ' + new URL(grant.callback).host).includes(term));
    const visible = expanded || term ? matches : matches.slice(0, PREVIEW_LIMIT);
    function resetSearch() {
        setSearch('');
        heading.current?.focus();
    }
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading
                level={2}
                id="aplicacoes"
                ref={heading}
                tabIndex={-1}
                className="flex scroll-mt-6 flex-wrap items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
                <ShieldCheck className="hidden size-5 text-accent min-[360px]:block" aria-hidden="true" />
                Aplicações conectadas
                <Chip size="sm" className="tabular-nums">
                    {grants.length}
                </Chip>
            </Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                As aplicações recebem o mesmo identificador da sua conta e só os dados que você permitiu. Sua senha e
                suas permissões ficam privadas.
            </Typography.Paragraph>
            {grants.length > 1 && (
                <SearchField aria-label="Buscar conexões" value={search} onChange={setSearch} className="min-w-0">
                    <SearchField.Group className="min-h-11 min-w-0">
                        <SearchField.SearchIcon />
                        <SearchField.Input placeholder="Nome ou domínio" className="min-w-0 text-base md:text-sm" />
                        <SearchField.ClearButton aria-label="Limpar busca" />
                    </SearchField.Group>
                </SearchField>
            )}
            {(term || grants.length > PREVIEW_LIMIT) && (
                <div className="flex min-h-11 items-center justify-between gap-2">
                    <Typography.Paragraph role="status" size="sm" color="muted">
                        {visible.length} de {grants.length} conexões
                    </Typography.Paragraph>
                    {!term && (
                        <Button
                            variant="ghost"
                            className="min-h-11"
                            aria-expanded={expanded}
                            onPress={() => setExpanded(!expanded)}
                        >
                            {expanded ? 'Ver menos' : 'Ver todas'}
                        </Button>
                    )}
                </div>
            )}
            {matches.length ? (
                <ul className="min-w-0 divide-y divide-border">
                    {visible.map((grant) => {
                        const latest = activity.find((event) => event.clientId === grant.clientId);
                        return (
                            <li
                                data-grant={grant.clientId}
                                key={grant.clientId}
                                className="flex min-w-0 flex-col gap-2 py-4 last:pb-0 sm:flex-row sm:items-center sm:gap-3"
                            >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <LayoutGrid
                                        aria-hidden="true"
                                        className="size-10 shrink-0 rounded-lg bg-accent/10 p-2.5 text-accent"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <Typography.Heading
                                            level={3}
                                            className="line-clamp-2 wrap-anywhere"
                                            title={grant.name}
                                        >
                                            {grant.name}
                                        </Typography.Heading>
                                        <Typography.Paragraph size="sm" color="muted" truncate title={grant.callback}>
                                            {new URL(grant.callback).host}
                                        </Typography.Paragraph>
                                        <Typography.Paragraph size="xs" color="muted">
                                            {grant.sandbox ? 'Teste' : 'Produção'} · Cadastro #{grant.id}
                                        </Typography.Paragraph>
                                        <Typography.Paragraph size="xs" color="muted">
                                            {received(grant)
                                                ? `Recebe seu ${received(grant)}`
                                                : 'Recebe só o identificador'}
                                        </Typography.Paragraph>
                                        {grant.profile.description && (
                                            <Typography.Paragraph
                                                size="sm"
                                                className="mt-2 whitespace-pre-line wrap-anywhere"
                                            >
                                                {grant.profile.description}
                                            </Typography.Paragraph>
                                        )}
                                        <div className="flex min-w-0 flex-col items-start">
                                            <ProjectLinks {...grant.profile} />
                                            {grant.published && (
                                                <Link
                                                    prefetch
                                                    href={panelUrls.publicApp(grant.clientId)}
                                                    className="inline-flex min-h-11 items-center text-sm text-accent hover:underline"
                                                >
                                                    Página do app
                                                    <span className="sr-only">{` ${grant.name}, cadastro #${grant.id}`}</span>
                                                </Link>
                                            )}
                                        </div>
                                        {latest && (
                                            <Typography.Paragraph size="xs" color="muted" className="mt-1">
                                                {latest.action} ·{' '}
                                                <time dateTime={latest.occurredAt}>
                                                    {date.format(new Date(latest.occurredAt))} (Brasília)
                                                </time>
                                            </Typography.Paragraph>
                                        )}
                                    </div>
                                </div>
                                <RevokeAccess grant={grant} afterRemoval={resetSearch} />
                            </li>
                        );
                    })}
                </ul>
            ) : grants.length ? (
                <EmptyState
                    icon={SearchX}
                    title="Nenhuma conexão encontrada"
                    description="Confira a busca ou veja todas as aplicações."
                    action={
                        <Button
                            variant="secondary"
                            className="min-h-11"
                            onPress={() => {
                                setExpanded(true);
                                resetSearch();
                            }}
                        >
                            Ver todas
                        </Button>
                    }
                />
            ) : (
                <EmptyState
                    icon={Link2}
                    title="Nenhuma aplicação conectada"
                    description="Entre em uma aplicação com seu He4rt ID para vê-la aqui."
                />
            )}
        </Card>
    );
}
