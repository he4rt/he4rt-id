import { adminUrls } from '../../../lib/urls';
import type { Directory, Section } from './types';

const root = '/admin/identity';

type Query = Partial<Pick<Directory<unknown>, 'search' | 'state' | 'filters' | 'page'>>;

function query(section: Section['value'], { search = '', page = 1, state = 'all', filters = {} }: Query = {}) {
    const params = new URLSearchParams({ section });
    if (state !== 'all' || (section === 'clients' && search === 'pending')) params.set('state', state);
    if (search) params.set('q', search);
    for (const [key, value] of Object.entries(filters)) {
        if (value) params.set(key, value);
    }
    if (page > 1) params.set('page', String(page));
    return '?' + params.toString();
}

function afterRemoval(directory: Directory<unknown>, removesRow: boolean) {
    return removesRow && directory.rows.length === 1 && directory.page > 1 ? directory.page - 1 : directory.page;
}

export const urls = {
    account: adminUrls.panel,
    directory: () => root,
    section: (section: Section['value'], params?: Query) => root + query(section, params),
    registration: () => '/docs/apps/registro#escolha-a-url-de-retorno',
    accountChange: (id: number, suspended: boolean, directory: Directory<unknown>) =>
        root +
        '/accounts/' +
        id +
        (suspended ? '/reactivations' : '/suspensions') +
        query('accounts', { ...directory, page: afterRemoval(directory, directory.state === 'suspended') }),
    review: (id: number, directory: Directory<unknown>) =>
        root +
        '/clients/' +
        id +
        '/reviews' +
        query('clients', { ...directory, page: afterRemoval(directory, directory.state !== 'all') }),
    rotate: () => root + '/keys',
};
