import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import type { Listing } from '../types';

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

export function DirectoryFilters({
    section,
    pending,
    onSelect,
}: {
    section: Listing;
    pending: boolean;
    onSelect: (state: string) => void;
}) {
    if (section.value !== 'accounts' && section.value !== 'clients') return null;
    const { state } = section.data;
    return (
        <div
            role="group"
            aria-label="Filtrar por situação"
            className="flex w-fit flex-wrap items-center gap-1 rounded-xl bg-background p-1"
        >
            {filters[section.value].map(([value, label]) => (
                <Button
                    key={value}
                    type="button"
                    variant="ghost"
                    aria-pressed={state === value}
                    isDisabled={pending}
                    onPress={() => onSelect(value)}
                    className="min-h-11 gap-1 rounded-lg px-3 text-sm text-muted aria-pressed:bg-accent/15 aria-pressed:text-accent"
                >
                    <Check aria-hidden="true" className={value === state ? 'size-4' : 'invisible size-4'} />
                    {label}
                </Button>
            ))}
        </div>
    );
}
