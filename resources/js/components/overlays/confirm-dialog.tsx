import { ErrorMessage } from '@/components/ui/error-message';
import { Typography } from '@/components/ui/typography';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Check } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

export interface ConfirmDialogProps {
    trigger: ReactElement;
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => void | Promise<void>;
    errorMessage?: string;
}

export function ConfirmDialog({
    trigger,
    title,
    description,
    confirmLabel,
    destructive = false,
    onConfirm,
    errorMessage = 'Não foi possível concluir a ação. Tente novamente.',
}: ConfirmDialogProps) {
    const descriptionId = useId();
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);

    function changeOpen(next: boolean) {
        if (pending) return;
        if (next) setFailed(false);
        setOpen(next);
    }

    async function confirm() {
        if (pending) return;
        setPending(true);
        try {
            await onConfirm();
            setOpen(false);
        } catch {
            setFailed(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <AlertDialog isOpen={open} onOpenChange={changeOpen}>
            {trigger}
            <AlertDialog.Backdrop isKeyboardDismissDisabled={pending}>
                <AlertDialog.Container className="max-h-dvh">
                    <AlertDialog.Dialog aria-describedby={descriptionId} className="max-w-md">
                        <AlertDialog.Header>
                            <AlertDialog.Icon status={destructive ? 'danger' : 'accent'} />
                            <AlertDialog.Heading title={title} className="line-clamp-2 wrap-anywhere">
                                {title}
                            </AlertDialog.Heading>
                        </AlertDialog.Header>
                        <AlertDialog.Body>
                            <Typography.Paragraph
                                size="sm"
                                id={descriptionId}
                                className="whitespace-pre-line wrap-anywhere"
                            >
                                {description}
                            </Typography.Paragraph>
                            {failed && (
                                <ErrorMessage role="alert" className="mt-3 block text-sm wrap-anywhere">
                                    {errorMessage}
                                </ErrorMessage>
                            )}
                        </AlertDialog.Body>
                        <AlertDialog.Footer>
                            <Button autoFocus slot="close" variant="tertiary" isDisabled={pending}>
                                Cancelar
                            </Button>
                            <Button
                                variant={destructive ? 'danger' : 'primary'}
                                isPending={pending}
                                onPress={confirm}
                                className="max-w-full"
                            >
                                <span className="grid size-4 shrink-0 place-items-center">
                                    {pending ? (
                                        <Spinner color="current" size="sm" aria-label="Processando" />
                                    ) : (
                                        <Check className="size-4" aria-hidden="true" />
                                    )}
                                </span>
                                <span className="min-w-0 truncate" title={confirmLabel}>
                                    {confirmLabel}
                                </span>
                            </Button>
                        </AlertDialog.Footer>
                    </AlertDialog.Dialog>
                </AlertDialog.Container>
            </AlertDialog.Backdrop>
        </AlertDialog>
    );
}
