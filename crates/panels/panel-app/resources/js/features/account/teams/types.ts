import type { AccountPage, Team } from '../../../lib/types';

export type TeamPage = AccountPage & {
    team: Team;
    canManage: boolean;
    flags: { memberDirectory: boolean };
    members: { id: number; name: string; email: string; owner: boolean }[];
};
