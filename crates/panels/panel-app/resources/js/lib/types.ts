export type Account = {
    name: string;
    email: string;
    createdAt: string;
    canAdmin: boolean;
};

export type AccountPage = { account: Account };

export type RegistrationFlags = { registrationEnabled: boolean };
