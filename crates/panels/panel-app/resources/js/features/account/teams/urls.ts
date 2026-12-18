import { panelUrls } from '../../../lib/urls';
export const teamUrls = {
    members: (id: number) => `${panelUrls.team(id)}/members`,
    leave: (id: number) => `${panelUrls.team(id)}/membership`,
    ownership: (id: number) => `${panelUrls.team(id)}/ownership`,
};
