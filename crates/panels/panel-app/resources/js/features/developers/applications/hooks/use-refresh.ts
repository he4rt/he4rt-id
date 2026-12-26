import { router } from '@inertiajs/react';
import { useState } from 'react';

export function useRefresh(url: string, only: string[]) {
    const [pending, setPending] = useState(false);
    const [stale, setStale] = useState(false);

    function failed() {
        setStale(true);
        return false;
    }

    function refresh() {
        if (pending) return;
        router.visit(url, {
            only: [...only, 'status'],
            preserveScroll: true,
            preserveState: true,
            onStart: () => setPending(true),
            onSuccess: () => setStale(false),
            onHttpException: failed,
            onNetworkError: failed,
            onFinish: () => setPending(false),
        });
    }

    return { pending, stale, refresh };
}
