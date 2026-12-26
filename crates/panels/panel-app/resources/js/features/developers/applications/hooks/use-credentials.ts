import { usePage } from '@inertiajs/react';
import type { Credentials } from '../types';

function isCredentials(value: unknown): value is Credentials {
    return (
        !!value &&
        typeof value === 'object' &&
        'clientId' in value &&
        typeof value.clientId === 'string' &&
        'secret' in value &&
        typeof value.secret === 'string'
    );
}

export function useCredentials() {
    const { credentials } = usePage().flash;
    return isCredentials(credentials) ? credentials : undefined;
}
