import type { Account } from '../../../lib/types';

export type Application = {
    id: number;
    clientId: string;
    project: string;
    name: string;
    environment: 'sandbox' | 'production';
    callback: string;
    status: string;
};

export type Activity = {
    id: number;
    clientId: string;
    action: string;
    occurredAt: string;
};

export type Credentials = {
    clientId: string;
    secret: string;
};

export type ApplicationsPage = {
    account: Account;
    issuer: string;
    applications: Application[];
    activity: Activity[];
};
