import { Link } from '@inertiajs/react';
import { Check } from 'lucide-react';
import type { Listing } from '../types';
import { urls } from '../urls';

const filters = {
    clients: [
        ['all', 'Todas'],
        ['pending', 'Em análise'],
        ['active', 'Ativas'],
        ['rejected', 'Recusadas'],
        ['disabled', 'Desativadas'],
    ],
    accounts: [
        ['all', 'Todas'],
        ['suspended', 'Suspensas'],
    ],
};

export function DirectoryFilters({ section }: { section: Listing }) {
    if (section.value !== 'accounts' && section.value !== 'clients') return null;
    const { state, search, total } = section.data;
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <nav aria-label="Filtrar por situação" className="flex flex-wrap items-center gap-1">
                {filters[section.value].map(([value, label]) => (
                    <Link
                        key={value}
                        href={urls.section(section.value, search, 1, value)}
                        aria-current={value === state ? 'page' : undefined}
                        prefetch
                        preserveScroll
                        className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted hover:bg-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=page]:bg-accent/15 aria-[current=page]:text-accent"
                    >
                        {value === state && <Check aria-hidden="true" className="size-4" />}
                        {label}
                    </Link>
                ))}
            </nav>
            <span role="status" className="text-sm text-muted tabular-nums">
                {total.toLocaleString('pt-BR')} {total === 1 ? 'resultado' : 'resultados'}
            </span>
        </div>
    );
}
