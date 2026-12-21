import { usePage } from '@inertiajs/react';

export function useIdentity() {
    const { props, url } = usePage();
    const enabled = props.he4rtId === true;
    const tx = enabled ? new URLSearchParams(url.split('?')[1]).get('tx') : null;
    const query = tx && /^[a-zA-Z0-9_-]{43}$/.test(tx) ? `?tx=${tx}` : '';
    return { enabled, query };
}
