export type Account = {
    name: string;
    email: string;
    emailVerified: boolean;
    avatar: 'heart' | 'cat' | 'code' | 'rocket' | null;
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

export type ProjectInfo = {
    description: string | null;
    repositoryUrl: string | null;
    landingUrl: string | null;
};

/** Account data that an application asks for besides the identifier. */
export type SharedData = { name: string | null; email: string | null };
