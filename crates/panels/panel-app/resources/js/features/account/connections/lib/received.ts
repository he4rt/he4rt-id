import type { Grant } from '../types';

/** The account data that an app reads besides the identifier, or an empty string. */
export function received({ sharesName, sharesEmail }: Grant) {
    return [sharesName && 'nome', sharesEmail && 'e-mail'].filter(Boolean).join(' e ');
}
