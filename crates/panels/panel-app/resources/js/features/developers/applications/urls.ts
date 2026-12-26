import { panelUrls } from '../../../lib/urls';

const index = panelUrls.developers;
const show = (id: number) => index() + '/' + id;

export const urls = {
    index,
    create: () => index() + '/create',
    show,
    profile: (id: number) => index() + '/' + id + '/profile',
    rotate: (id: number) => show(id) + '/secrets',
    disable: show,
    discovery: (issuer: string) => new URL('/.well-known/openid-configuration', issuer).href,
    authorization: (issuer: string, params: URLSearchParams) => {
        const url = new URL('/authorize', issuer);
        url.search = params.toString();
        return url.href;
    },
};
