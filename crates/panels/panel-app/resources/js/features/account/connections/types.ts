import type { Account } from '../../../lib/types';

export type Product = {
    clientId: string;
    name: string;
    origin: string;
    description: string;
};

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
    products: Product[];
    grants: Grant[];
    activity: Activity[];
};
