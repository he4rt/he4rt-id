import { Form, router } from '@inertiajs/react';
import { Unlink } from 'lucide-react';
import { useId, useState } from 'react';
import { AlertDialog } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Typography } from '@/components/ui/typography';
import { received } from '../lib/received';
import type { Grant } from '../types';
import { urls } from '../urls';

export function RevokeAccess({ grant, afterRemoval }: { grant: Grant; afterRemoval: () => void }) {
    const [open, setOpen] = useState(false);
    const [failure, setFailure] = useState<string>();
    const description = useId();
    const registration = `${grant.sandbox ? 'Teste' : 'Produção'}, cadastro #${grant.id}`;
    const title = 'Retirar o acesso de ' + grant.name + '?';
    function failed() {
        setFailure('Não foi possível confirmar a retirada. Atualize a página e tente de novo.');
        return false;
    }
    return (
        <Form
            action={urls.revoke(grant.clientId)}
            method="delete"
            transform={() => ({ confirmed: 1, generation: grant.generation })}
            className="shrink-0"
            onStart={() => setFailure(undefined)}
            onHttpException={failed}
            onNetworkError={failed}
            onError={(errors) => setFailure(Object.values(errors)[0])}
            onSuccess={() => {
                setOpen(false);
                router.flushAll();
                afterRemoval();
            }}
        >
            {({ processing, submit }) => (
                <AlertDialog
                    isOpen={open}
                    onOpenChange={(next) => {
                        if (processing) return;
                        setFailure(undefined);
                        setOpen(next);
                    }}
                >
                    <Button variant="ghost" className="min-h-11 w-full text-danger sm:w-auto">
                        Retirar acesso<span className="sr-only">{` de ${grant.name}, ${registration}`}</span>
                    </Button>
                    <AlertDialog.Backdrop isKeyboardDismissDisabled={processing}>
                        <AlertDialog.Container className="max-h-dvh">
                            <AlertDialog.Dialog aria-describedby={description} className="max-w-md">
                                <AlertDialog.Header>
                                    <AlertDialog.Icon status="danger" />
                                    <AlertDialog.Heading title={title} className="line-clamp-2 wrap-anywhere">
                                        {title}
                                    </AlertDialog.Heading>
                                </AlertDialog.Header>
                                <AlertDialog.Body>
                                    <Typography.Paragraph id={description} color="muted" size="sm">
                                        <strong className="mb-2 block wrap-anywhere text-foreground">
                                            {new URL(grant.callback).host} · {registration}
                                        </strong>
                                        A aplicação precisará da sua autorização no próximo login. Para encerrar sessões
                                        já abertas, saia também no próprio app.
                                        {received(grant) &&
                                            ` O app pode ter guardado seu ${received(grant)}. Para apagar, fale com quem cuida do app.`}
                                    </Typography.Paragraph>
                                    {failure && (
                                        <Typography.Paragraph
                                            role="alert"
                                            size="sm"
                                            className="mt-3 text-danger wrap-anywhere"
                                        >
                                            {failure}
                                        </Typography.Paragraph>
                                    )}
                                </AlertDialog.Body>
                                <AlertDialog.Footer>
                                    <Button autoFocus slot="close" variant="tertiary" isDisabled={processing}>
                                        Cancelar
                                    </Button>
                                    <Button variant="danger" isPending={processing} onPress={() => submit()}>
                                        {processing ? (
                                            <Spinner size="sm" color="current" aria-label="Retirando acesso" />
                                        ) : (
                                            <Unlink className="size-4" aria-hidden="true" />
                                        )}
                                        Retirar acesso
                                    </Button>
                                </AlertDialog.Footer>
                            </AlertDialog.Dialog>
                        </AlertDialog.Container>
                    </AlertDialog.Backdrop>
                </AlertDialog>
            )}
        </Form>
    );
}
