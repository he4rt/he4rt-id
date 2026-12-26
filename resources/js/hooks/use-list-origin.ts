import { router } from '@inertiajs/react';
import { useSyncExternalStore } from 'react';

const originKey = 'navigation:from-list';

// Only a same-tab visit from the list marks the detail's history entry.
export function rememberOrigin(detail: string) {
    return ({ component }: { component: string }) => {
        if (component === detail) router.remember(true, originKey);
    };
}

function subscribeToVisits(notify: () => void) {
    return router.on('finish', notify);
}

export function useListOrigin() {
    const fromList = useSyncExternalStore(
        subscribeToVisits,
        () => router.restore(originKey) === true && window.history.length > 1,
        () => false,
    );

    function restoreOrigin() {
        if (!fromList) return;
        window.history.back();
        return false;
    }

    return { fromList, restoreOrigin };
}
