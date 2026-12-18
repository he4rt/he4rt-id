import { router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog, type ConfirmDialogProps } from '@/components/overlays/confirm-dialog';

type ConfirmVisitProps = Omit<ConfirmDialogProps, 'onConfirm' | 'errorMessage'> & {
    action: string;
    method: 'post' | 'delete';
    data?: Record<string, number | string>;
};

export function ConfirmVisit({ action, method, data, ...dialog }: ConfirmVisitProps) {
    const [error, setError] = useState<string>();

    function submit() {
        setError(undefined);
        return new Promise<void>((resolve, reject) => {
            const failed = () => reject(new Error('A ação não foi concluída.'));
            router.visit(action, {
                method,
                data,
                preserveState: true,
                preserveScroll: Boolean(data),
                onSuccess: () => {
                    router.flushAll();
                    resolve();
                },
                onError: (errors) => {
                    setError(Object.values(errors)[0]);
                    failed();
                },
                onHttpException: failed,
                onNetworkError: failed,
                onCancel: failed,
            });
        });
    }

    return <ConfirmDialog {...dialog} errorMessage={error} onConfirm={submit} />;
}
