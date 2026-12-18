import { adminUrls } from '../../../lib/urls';

export const teamUrls = {
    index: adminUrls.teams,
    create: () => `${adminUrls.teams()}/create`,
    show: (id: number) => `${adminUrls.teams()}/${id}`,
    members: (id: number) => `${adminUrls.teams()}/${id}/members`,
    ownership: (id: number) => `${adminUrls.teams()}/${id}/ownership`,
};
