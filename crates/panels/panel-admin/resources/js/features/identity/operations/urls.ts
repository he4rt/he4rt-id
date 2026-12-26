import { adminUrls } from '../../../lib/urls';
import type { Directory, Section } from './types';

const root = '/admin/identity';

function query(section: Section['value'], search = '', page = 1, state = 'all') {
    const params = new URLSearchParams({ section });
    if (state !== 'all' || (section === 'clients' && search === 'pending')) params.set('state', state);
    if (search) params.set('q', search);
    if (page > 1) params.set('page', String(page));
    return '?' + params.toString();
}

function afterRemoval(filters: Directory<unknown>, removesRow: boolean) {
    return removesRow && filters.rows.length === 1 && filters.page > 1 ? filters.page - 1 : filters.page;
}

export const urls = {
    account: adminUrls.panel,
    directory: () => root,
    section: (section: Section['value'], search?: string, page?: number, state?: string) =>
        root + query(section, search, page, state),
    accountChange: (id: number, suspended: boolean, filters: Directory<unknown>) =>
        root +
        '/accounts/' +
        id +
        (suspended ? '/reactivations' : '/suspensions') +
        query('accounts', filters.search, afterRemoval(filters, filters.state === 'suspended'), filters.state),
    review: (id: number, filters: Directory<unknown>) =>
        root +
        '/clients/' +
        id +
        '/reviews' +
        query('clients', filters.search, afterRemoval(filters, filters.state !== 'all'), filters.state),
    rotate: () => root + '/keys',
};
