import type { AccountPage } from '../../lib/types';

export type HomePage = AccountPage & { flags: { compactDashboard: boolean } };
