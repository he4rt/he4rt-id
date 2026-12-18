import { adminUrls } from '../../../lib/urls';

export const teamUrls = {
    flags: (slug: string) => `${adminUrls.featureFlags()}?team=${encodeURIComponent(slug)}`,
    index: adminUrls.teams,
    create: () => `${adminUrls.teams()}/create`,
    show: (id: number) => `${adminUrls.teams()}/${id}`,
    members: (id: number) => `${adminUrls.teams()}/${id}/members`,
    ownership: (id: number) => `${adminUrls.teams()}/${id}/ownership`,
};
