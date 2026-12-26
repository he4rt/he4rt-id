import type { RegistrationFlags } from '../../../lib/types';

export type LoginPage = { flags: RegistrationFlags };

export type ResetLink = {
    email: string;
    token: string;
};

export type PasswordConfirmation = { intention: string | null };
