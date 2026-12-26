import { panelUrls } from '../../../lib/urls';
import type { ProductId } from './types';

type LoginOptions = { prompt: 'login' | 'none' | 'consent' } | { max_age: '0' };

export const urls = {
    show: (product: ProductId) => panelUrls.product(product),
    login: (product: ProductId, options?: LoginOptions) =>
        panelUrls.product(product) + '/login' + (options ? '?' + new URLSearchParams(options).toString() : ''),
    logout: (product: ProductId) => panelUrls.product(product) + '/logout',
    selection: (product: ProductId, entry: number) => panelUrls.product(product) + '/selections/' + entry,
    studio: () => panelUrls.product('academy') + '/studio',
    role: () => panelUrls.product('academy') + '/role',
};
