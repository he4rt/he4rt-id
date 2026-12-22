import { panelUrls } from '../../../lib/urls';

const index = panelUrls.developers;

export const urls = {
    index,
    rotate: (id: number) => index() + '/' + id + '/secrets',
    disable: (id: number) => index() + '/' + id,
    discovery: (issuer: string) => new URL('/.well-known/openid-configuration', issuer).href,
    authorization: (issuer: string, params: URLSearchParams) => {
        const url = new URL('/authorize', issuer);
        url.search = params.toString();
        return url.href;
    },
};
