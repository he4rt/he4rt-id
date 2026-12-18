import type { AccountPage } from '../../../lib/types';

export type SecurityPage = AccountPage & {
    passkeyEnrolled: boolean;
    totpEnabled: boolean;
    totpEnrolled: boolean;
};
