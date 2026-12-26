import { usePage } from '@inertiajs/react';

export function useIdentity() {
    const { props, url } = usePage();
    const enabled = props.he4rtId === true;
    const current = new URLSearchParams(enabled ? url.split('?')[1] : '');
    const tx = current.get('tx');
    const kept = new URLSearchParams();
    if (tx && /^[a-zA-Z0-9_-]{43}$/.test(tx)) kept.set('tx', tx);
    if (current.get('start') === 'app') kept.set('start', 'app');
    return { enabled, query: kept.size ? `?${kept}` : '' };
}
