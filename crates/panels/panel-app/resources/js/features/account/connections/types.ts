import type { Account } from '../../../lib/types';

export type Grant = {
    generation: string;
    clientId: string;
    name: string;
    callback: string;
};

export type Activity = {
    id: number;
    clientId: string;
    name: string;
    action: string;
    occurredAt: string;
};

export type ConnectionsPage = {
    account: Account;
    passwordOnly: boolean;
    grants: Grant[];
    activity: Activity[];
};
