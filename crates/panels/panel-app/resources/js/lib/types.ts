export type Account = {
    name: string;
    email: string;
    avatar: 'heart' | 'cat' | 'code' | 'rocket' | null;
    createdAt: string;
    canAdmin: boolean;
    teams: Team[];
    currentTeam: Team | null;
};

export type AccountPage = { account: Account };

export type RegistrationFlags = { registrationEnabled: boolean };

export type Product = {
    clientId: string;
    name: string;
    origin: string;
    description: string;
};

export type Team = {
    id: number;
    name: string;
    slug: string;
    color: string;
};
