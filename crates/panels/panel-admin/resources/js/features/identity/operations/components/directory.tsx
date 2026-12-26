import { Form, Link, router } from '@inertiajs/react';
import { SearchX, X } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { SubmitButton } from '@/components/forms/submit-button';
import { ResultsPagination } from '@/components/navigation/results-pagination';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SearchField } from '@/components/ui/search-field';
import type { Listing } from '../types';
import { urls } from '../urls';
import { AuditFilters } from './audit-filters';
import { Accounts } from './accounts';
import { Applications } from './applications';
import { DirectoryFilters } from './directory-filters';
import { Log } from './log';

const copy = {
    accounts: { label: 'Buscar contas', hint: 'Nome, e-mail ou ID', empty: 'Nenhuma conta cadastrada.' },
    clients: {
        label: 'Buscar aplicações',
        hint: 'Nome, projeto, ID ou domínio',
        empty: 'Os cadastros do Developers aparecerão aqui.',
    },
    activity: {
        label: 'Buscar no histórico de acessos',
        hint: 'ID da conta, evento ou Client ID',
        empty: 'Os eventos de login e consentimento aparecerão aqui.',
    },
    audit: {
        label: 'Buscar operações',
        hint: 'Operação, ID ou chave',
        empty: 'As ações administrativas aparecerão aqui.',
    },
};

const options = {
    only: ['section', 'summary', 'status'],
    preserveState: true,
    preserveScroll: true,
};

const filterLabels: Record<string, string> = {
    client: 'Client ID',
    publisher: 'Publicador',
    actor: 'Operador',
    target: 'Alvo',
    operation: 'Operação',
    from: 'De',
    to: 'Até',
};

function appliedValue(section: Listing, key: string, value: string) {
    if (key === 'operation' && section.value === 'audit') {
        return section.data.operations.find((option) => option.value === value)?.label ?? value;
    }
    if (key === 'from' || key === 'to') return value.split('-').reverse().join('/');
    if (key === 'publisher' || key === 'actor') return value.startsWith('#') ? value : '#' + value;
    return value;
}

export function Directory({ section }: { section: Listing }) {
    const [pending, setPending] = useState(false);
    const { page, pageSize, total, search, state, rows, filters } = section.data;
    const filtered = !!search || state !== 'all' || Object.keys(filters).length > 0;
    const history = section.value === 'activity';
    const account = history && /^#?\d+$/.test(search) ? search.replace('#', '') : '';
    const unit = history ? (total === 1 ? 'evento' : 'eventos') : total === 1 ? 'resultado' : 'resultados';
    const { label, hint, empty } = copy[section.value];

    const searchInput = useRef<HTMLInputElement>(null);
    const summary = useRef<HTMLSpanElement>(null);
    const previousPage = useRef(page);

    useLayoutEffect(() => {
        if (previousPage.current === page) return;
        previousPage.current = page;
        // Let a closing confirmation release its focus trap before focusing the new page.
        const frame = requestAnimationFrame(() => {
            summary.current?.focus({ preventScroll: true });
            summary.current?.scrollIntoView({ block: 'start' });
        });
        return () => cancelAnimationFrame(frame);
    }, [page]);

    function visit(next: number, term = search, filter = state) {
        if (pending) return;
        router.visit(urls.section(section.value, { search: term, page: next, state: filter, filters }), {
            ...options,
            onStart: () => setPending(true),
            onFinish: () => setPending(false),
        });
    }

    return (
        <Card className="min-w-0 gap-4 border border-border p-4 shadow-none sm:p-5">
            <div
                className={
                    section.value === 'accounts'
                        ? 'flex flex-wrap items-center justify-between gap-3'
                        : 'flex flex-col gap-3'
                }
            >
                <Form
                    key={JSON.stringify([search, state, filters])}
                    action={urls.directory()}
                    transform={() => ({
                        section: section.value,
                        state,
                        ...(section.value === 'audit' ? {} : filters),
                    })}
                    options={options}
                    onStart={() => setPending(true)}
                    onFinish={() => setPending(false)}
                    className="flex min-w-0 flex-1 basis-auto flex-wrap items-end gap-2"
                >
                    {section.value === 'audit' && <AuditFilters section={section} pending={pending} />}
                    <SearchField
                        name="q"
                        defaultValue={search}
                        className="min-w-0 flex-1 basis-full sm:basis-36"
                        isReadOnly={pending}
                    >
                        <Label className="sr-only">{label}</Label>
                        <SearchField.Group className="min-h-11">
                            <SearchField.SearchIcon />
                            <SearchField.Input
                                ref={searchInput}
                                placeholder={hint}
                                maxLength={120}
                                className="min-w-0 text-base md:text-sm"
                            />
                            <SearchField.ClearButton aria-label="Limpar campo de busca" />
                        </SearchField.Group>
                    </SearchField>
                    <SubmitButton variant="primary" className="min-h-11 rounded-xl max-sm:px-4" isDisabled={pending}>
                        Buscar
                    </SubmitButton>
                    {filtered && (
                        <Link
                            prefetch
                            preserveScroll
                            href={urls.section(section.value)}
                            className={buttonVariants({ variant: 'ghost', className: 'min-h-11' })}
                        >
                            Limpar filtros
                        </Link>
                    )}
                </Form>
                <DirectoryFilters
                    section={section}
                    pending={pending}
                    onSelect={(filter) => visit(1, searchInput.current?.value ?? search, filter)}
                />
            </div>
            {Object.keys(filters).length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {Object.entries(filters).map(([key, value]) => (
                        <Link
                            key={key}
                            prefetch
                            only={options.only}
                            preserveScroll
                            href={urls.section(section.value, {
                                search,
                                state,
                                filters: { ...filters, [key]: undefined },
                            })}
                            className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg bg-default px-3 text-sm wrap-anywhere hover:underline"
                        >
                            <span className="sr-only">Remover filtro</span>
                            {filterLabels[key]} {appliedValue(section, key, value)}
                            <X aria-hidden="true" className="size-4 shrink-0" />
                        </Link>
                    ))}
                </div>
            )}
            <span
                ref={summary}
                role="status"
                tabIndex={-1}
                className="scroll-mt-4 rounded-lg text-sm text-muted tabular-nums focus-visible:outline-2 focus-visible:outline-focus"
            >
                {total > pageSize && rows.length > 0
                    ? `${(page - 1) * pageSize + 1}–${(page - 1) * pageSize + rows.length} de `
                    : ''}
                {total.toLocaleString('pt-BR')} {unit}
                {account && ' da conta #' + account}
            </span>
            {!rows.length ? (
                page > 1 || filtered ? (
                    <EmptyState
                        icon={SearchX}
                        title={
                            page > 1
                                ? 'Esta página ficou vazia'
                                : filters.publisher && !search && state === 'all'
                                  ? 'Nenhum app publicado por esta conta'
                                  : 'Nenhum resultado'
                        }
                        description={
                            page > 1
                                ? 'Os registros podem ter mudado desde a última consulta.'
                                : 'Confira o termo usado ou volte à lista completa.'
                        }
                        action={
                            <Link
                                prefetch
                                href={
                                    page > 1
                                        ? urls.section(section.value, { search, state, filters })
                                        : urls.section(section.value)
                                }
                                className={buttonVariants({ variant: 'secondary' })}
                            >
                                {page > 1 ? 'Voltar à primeira página' : 'Ver lista completa'}
                            </Link>
                        }
                    />
                ) : (
                    <EmptyState title="Ainda sem registros" description={empty} />
                )
            ) : (
                <>
                    {section.value === 'accounts' && <Accounts directory={section.data} />}
                    {section.value === 'clients' && <Applications directory={section.data} />}
                    {(section.value === 'activity' || section.value === 'audit') && <Log section={section} />}
                    {total > pageSize && (
                        <ResultsPagination page={page} pageSize={pageSize} total={total} onPageChange={visit} />
                    )}
                </>
            )}
        </Card>
    );
}
