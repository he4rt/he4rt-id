import type { Account, ProjectInfo } from '../../../lib/types';

export type Application = {
    id: number;
    clientId: string;
    project: string;
    name: string;
    environment: 'sandbox' | 'production';
    callback: string;
    status: string;
    profile: ProjectInfo;
    published: boolean;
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

export type PublicApplication = {
    appName: string;
    profile: ProjectInfo;
};
