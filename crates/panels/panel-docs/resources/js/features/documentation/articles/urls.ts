import type { Heading } from './types';

export const articleUrl = (slug: string) => (slug === 'index' ? '/docs' : `/docs/${slug}`);
export const markdownUrl = (slug: string) => `/docs/${slug}.md`;
export const applicationsUrl = () => '/app/developers';
export const agentIndexUrl = () => '/llms.txt';
export const fullTextUrl = () => '/llms-full.txt';

export function sectionForHash(headings: Heading[], hash: string) {
    return headings.find(({ id }) => hash === '#' + encodeURIComponent(id));
}

export function shareUrl(slug: string, headings: Heading[]) {
    const url = new URL(articleUrl(slug), window.location.origin);
    const section = sectionForHash(headings, window.location.hash);
    if (section) url.hash = section.id;
    return url.href;
}
