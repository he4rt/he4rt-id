import type { Account, ProjectInfo } from '../../../lib/types';

export type Application = {
    id: number;
    clientId: string;
    project: string;
    name: string;
    environment: 'sandbox' | 'production';
    callback: string;
    status: string;
    statusLabel: string;
    profile: ProjectInfo;
    published: boolean;
};

export type Activity = {
    id: number;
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
    limit: number;
};

export type CreateApplicationPage = {
    account: Account;
    issuer: string;
    count: number;
    limit: number;
    draft: { name: string; project: string | null; environment: Application['environment']; callback: string } | null;
    draftUnavailable: boolean;
};

export type ApplicationPage = {
    account: Account;
    issuer: string;
    application: Application;
    activity: Activity[];
};

export type PublicApplication = {
    appName: string;
    sandbox: boolean;
    profile: ProjectInfo;
};
