import { router } from '@inertiajs/react';
import { useEffect } from 'react';
import { rememberOrigin } from '@/hooks/use-list-origin';

const focusKey = 'admin:directory-item';

export function useDirectoryItem(detail: string) {
    useEffect(() => {
        const id = router.restore<string>(focusKey);
        if (id) document.getElementById(id)?.focus({ preventScroll: true });
    }, []);

    return (id: number) => ({
        id: `result-${id}`,
        onBefore: () => router.remember(`result-${id}`, focusKey),
        onSuccess: rememberOrigin(detail),
    });
}
