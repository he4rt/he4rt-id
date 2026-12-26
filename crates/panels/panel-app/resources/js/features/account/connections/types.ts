import type { Account, ProjectInfo } from '../../../lib/types';

export type Grant = {
    id: number;
    sandbox: boolean;
    generation: string;
    clientId: string;
    name: string;
    callback: string;
    profile: ProjectInfo;
    published: boolean;
    sharesName: boolean;
    sharesEmail: boolean;
};

export type Activity = {
    id: number;
    clientId: string;
    name: string;
    action: string;
    occurredAt: string;
};

export type ConnectionsPage = {
    agents: AgentConnection[];
    account: Account;
    passwordOnly: boolean;
    grants: Grant[];
    activity: Activity[];
};

export type AgentConnection = {
    id: number;
    agent: string;
    destination: string;
    editApps: boolean;
    revokeConnections: boolean;
};
