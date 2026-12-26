import { router, useRemember } from '@inertiajs/react';
import { useEffect } from 'react';
import type { Application } from '../types';

type Filters = {
    search: string;
    environment: 'all' | Application['environment'];
    focusedId?: number;
};

const defaults: Filters = { search: '', environment: 'all' };
const listKey = 'developers:applications';

export function useApplicationList() {
    const [filters, setFilters] = useRemember<Filters>(defaults, listKey);

    useEffect(() => {
        if (filters.focusedId === undefined) return;
        const item = document.getElementById(`application-${filters.focusedId}`);
        item?.focus({ preventScroll: true });
    }, [filters.focusedId]);

    return {
        ...filters,
        setSearch: (search: string) => setFilters({ search, environment: filters.environment }),
        setEnvironment: (environment: Filters['environment']) => setFilters({ environment, search: filters.search }),
        resetFilters: () => setFilters(defaults),
        rememberItem: (focusedId: number) => router.remember({ ...filters, focusedId }, listKey),
    };
}
