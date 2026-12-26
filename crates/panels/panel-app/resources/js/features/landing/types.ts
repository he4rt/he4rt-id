import type { RegistrationFlags } from '../../lib/types';

export type LandingPage = { signedIn: boolean; flags: RegistrationFlags };

export type IdentityPage = LandingPage & { issuer: string };
