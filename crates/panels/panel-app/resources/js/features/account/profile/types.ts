import type { AccountPage } from '../../../lib/types';

export type SessionRow = {
    handle: string;
    current: boolean;
    browser: string;
    platform: string;
    lastActivity: string;
};

export type SecurityPage = AccountPage & {
    devices: SessionRow[];
    passwordOnly: boolean;
    passkeyEnrolled: boolean;
    totpEnabled: boolean;
    totpEnrolled: boolean;
    recoveryCodes: number;
    recentProof: boolean;
};
