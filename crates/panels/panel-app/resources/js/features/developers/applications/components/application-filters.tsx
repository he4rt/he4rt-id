import { Button } from '@/components/ui/button';
import { SearchField } from '@/components/ui/search-field';
import type { Application } from '../types';

const environments = [
    ['all', 'Todos'],
    ['sandbox', 'Teste'],
    ['production', 'Produção'],
] as const;

export type EnvironmentFilter = 'all' | Application['environment'];

export function ApplicationFilters({
    search,
    onSearch,
    environment,
    onEnvironment,
    total,
}: {
    search: string;
    onSearch: (value: string) => void;
    environment: EnvironmentFilter;
    onEnvironment: (value: EnvironmentFilter) => void;
    total: number;
}) {
    return (
        <div className="grid min-w-0 gap-2">
            <SearchField aria-label="Buscar aplicações" className="min-w-0" value={search} onChange={onSearch}>
                <SearchField.Group className="min-h-11 min-w-0">
                    <SearchField.SearchIcon />
                    <SearchField.Input
                        placeholder="Nome, projeto, domínio ou Client ID"
                        className="min-w-0 text-base md:text-sm"
                    />
                    <SearchField.ClearButton aria-label="Limpar busca" />
                </SearchField.Group>
            </SearchField>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por ambiente">
                    {environments.map(([key, label]) => (
                        <Button
                            key={key}
                            variant={environment === key ? 'secondary' : 'ghost'}
                            className="min-h-11 min-w-0 px-3"
                            aria-pressed={environment === key}
                            onPress={() => onEnvironment(key)}
                        >
                            {label}
                        </Button>
                    ))}
                </div>
                <span role="status" className="text-sm text-muted tabular-nums">
                    {total} {total === 1 ? 'aplicação' : 'aplicações'}
                </span>
            </div>
        </div>
    );
}
