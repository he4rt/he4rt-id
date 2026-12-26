import type { Product, RegistrationFlags } from '../../lib/types';

export type LandingPage = { signedIn: boolean; flags: RegistrationFlags };

export type IdentityLandingPage = LandingPage & { products: Product[] };
