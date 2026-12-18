import { router } from '@inertiajs/react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/overlays/confirm-dialog';
import { Button } from '@/components/ui/button';

type Operation = {
    url: string;
    label: string;
    description: string;
    memberId?: number;
    transfer?: boolean;
};

export function TeamOperation({ url, label, description, memberId, transfer }: Operation) {
    const [error, setError] = useState<string>();
    function submit() {
        setError(undefined);
        return new Promise<void>((resolve, reject) => {
            router.visit(url, {
                method: transfer ? 'post' : 'delete',
                data: memberId ? { user_id: memberId } : {},
                preserveScroll: Boolean(memberId),
                onSuccess: () => {
                    router.flushAll();
                    resolve();
                },
                onError: (errors) => setError(errors.user_id),
                onFinish: () => reject(new Error('Operação interrompida.')),
            });
        });
    }
    return (
        <ConfirmDialog
            trigger={<Button variant={transfer ? 'secondary' : 'danger-soft'}>{label}</Button>}
            title={label + '?'}
            description={description}
            confirmLabel={label}
            destructive={!transfer}
            onConfirm={submit}
            errorMessage={error}
        />
    );
}
