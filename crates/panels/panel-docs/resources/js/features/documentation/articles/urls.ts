export const articleUrl = (slug: string) => (slug === 'index' ? '/docs' : `/docs/${slug}`);
export const markdownUrl = (slug: string) => `/docs/${slug}.md`;
export const developersUrl = () => '/developers';
export const agentIndexUrl = () => '/llms.txt';
export const fullTextUrl = () => '/llms-full.txt';
