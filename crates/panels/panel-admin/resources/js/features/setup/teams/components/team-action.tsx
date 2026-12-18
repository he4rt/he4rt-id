import { router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog, type ConfirmDialogProps } from '@/components/overlays/confirm-dialog';

type TeamActionProps = Omit<ConfirmDialogProps, 'onConfirm' | 'errorMessage'> & {
    action: string;
    method: 'post' | 'delete';
    userId?: number;
};

export function TeamAction({ action, method, userId, ...dialog }: TeamActionProps) {
    const [error, setError] = useState<string>();

    function submit() {
        setError(undefined);
        return new Promise<void>((resolve, reject) => {
            const failed = () => reject(new Error('A ação não foi concluída.'));
            router.visit(action, {
                method,
                data: userId === undefined ? {} : { user_id: userId },
                preserveState: true,
                preserveScroll: userId !== undefined,
                onSuccess: () => {
                    router.flushAll();
                    resolve();
                },
                onError: (errors) => {
                    setError(errors.user_id);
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
