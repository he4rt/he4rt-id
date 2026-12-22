type Label = { value: string; label: string };

export type Summary = {
    accounts: number;
    active: number;
    suspended: number;
    pending: number;
};

export type Member = {
    id: number;
    name: string;
    email: string;
    admin: boolean;
    suspended: boolean;
    canSuspend: boolean;
};

export type Application = {
    id: number;
    name: string;
    owner: string;
    project: string;
    environment: Label;
    clientId: string;
    callback: string;
    status: Label;
    cleanup: boolean;
};

export type SignIn = {
    id: number;
    account: number;
    action: string;
    clientId: string;
    at: string;
};

export type Change = {
    id: number;
    actor: number | null;
    target: string;
    operation: Label;
    at: string;
};

export type SigningKey = {
    kid: string;
    keys: number;
    replicas: number;
};

export type Directory<T> = {
    search: string;
    state: string;
    page: number;
    pageSize: number;
    total: number;
    rows: T[];
};

export type Listing =
    | { value: 'accounts'; data: Directory<Member> }
    | { value: 'clients'; data: Directory<Application> }
    | { value: 'activity'; data: Directory<SignIn> }
    | { value: 'audit'; data: Directory<Change> };

export type Section = Listing | { value: 'keys'; data: SigningKey | null };

export type OperationsPage = {
    status: string | null;
    operator: string;
    section: Section;
    summary: Summary;
};
