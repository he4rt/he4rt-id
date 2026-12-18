import { router } from '@inertiajs/react';

export function reloadOnRestart() {
    if (!import.meta.env.DEV || typeof document === 'undefined') {
        return;
    }

    document.addEventListener('laravel:restarted', (event) => {
        event.preventDefault();
        router.reload();
    });
}
