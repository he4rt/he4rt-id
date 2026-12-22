import { adminUrls } from '../../../lib/urls';
import type { Directory, Section } from './types';

const root = '/admin/identity';

function query(section: Section['value'], search = '', page = 1) {
    const params = new URLSearchParams({ section });
    if (search) params.set('q', search);
    if (page > 1) params.set('page', String(page));
    return '?' + params.toString();
}

export const urls = {
    account: adminUrls.panel,
    directory: () => root,
    section: (section: Section['value'], search?: string, page?: number) => root + query(section, search, page),
    accountChange: (id: number, suspended: boolean, filters: Directory<unknown>) =>
        root +
        '/accounts/' +
        id +
        (suspended ? '/reactivations' : '/suspensions') +
        query('accounts', filters.search, filters.page),
    review: (id: number, filters: Directory<unknown>) =>
        root + '/clients/' + id + '/reviews' + query('clients', filters.search, filters.page),
    rotate: () => root + '/keys',
};
