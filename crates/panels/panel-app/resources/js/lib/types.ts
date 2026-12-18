export type Account = {
    name: string;
    email: string;
    createdAt: string;
    canAdmin: boolean;
    teams: Team[];
    currentTeam: Team | null;
};

export type AccountPage = { account: Account };

export type RegistrationFlags = { registrationEnabled: boolean };

export type Team = {
    id: number;
    name: string;
    slug: string;
    color: string;
};
