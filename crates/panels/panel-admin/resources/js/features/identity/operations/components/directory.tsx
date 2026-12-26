import { Form, Link, router } from '@inertiajs/react';
import { SearchX } from 'lucide-react';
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
        label: 'Buscar acessos',
        hint: 'Conta, evento ou Client ID',
        empty: 'Os eventos de login e consentimento aparecerão aqui.',
    },
    audit: {
        label: 'Buscar operações',
        hint: 'Conta, Client ID ou chave',
        empty: 'As ações administrativas aparecerão aqui.',
    },
};

const options = {
    only: ['section', 'summary', 'status'],
    preserveState: true,
    preserveScroll: true,
};

export function Directory({ section }: { section: Listing }) {
    const [pending, setPending] = useState(false);
    const { page, pageSize, total, search, state, rows } = section.data;
    const { label, hint, empty } = copy[section.value];

    const searchInput = useRef<HTMLInputElement>(null);
    const summary = useRef<HTMLSpanElement>(null);
    const previousPage = useRef(page);

    useLayoutEffect(() => {
        if (previousPage.current !== page) {
            previousPage.current = page;
            summary.current?.focus({ preventScroll: true });
            summary.current?.scrollIntoView({ block: 'start' });
        }
    }, [page]);

    function visit(next: number, term = search, filter = state) {
        if (pending) return;
        router.visit(urls.section(section.value, term, next, filter), {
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
                    key={JSON.stringify([search, state])}
                    action={urls.directory()}
                    transform={(data) => ({ ...data, section: section.value, state })}
                    options={options}
                    onStart={() => setPending(true)}
                    onFinish={() => setPending(false)}
                    className="flex min-w-0 flex-1 basis-auto flex-wrap items-end gap-2"
                >
                    <SearchField
                        name="q"
                        defaultValue={search}
                        className="min-w-0 flex-1 basis-36"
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
                    {(search || state !== 'all') && (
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
            <span
                ref={summary}
                role="status"
                tabIndex={-1}
                className="scroll-mt-4 rounded-lg text-sm text-muted tabular-nums focus-visible:outline-2 focus-visible:outline-focus"
            >
                {rows.length > 0 ? `${(page - 1) * pageSize + 1}–${(page - 1) * pageSize + rows.length} de ` : ''}
                {total.toLocaleString('pt-BR')} {total === 1 ? 'resultado' : 'resultados'}
            </span>
            {!rows.length ? (
                page > 1 || search || state !== 'all' ? (
                    <EmptyState
                        icon={SearchX}
                        title={page > 1 ? 'Esta página ficou vazia' : 'Nenhum resultado'}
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
                                        ? urls.section(section.value, search, 1, state)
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
                    <ResultsPagination page={page} pageSize={pageSize} total={total} onPageChange={visit} />
                </>
            )}
        </Card>
    );
}
