import { Button, Spinner } from '@heroui/react';
import { Form, router } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { panelUrls } from '../lib/urls';

export function LogoutForm() {
    return (
        <Form action={panelUrls.logout()} method="post" onSuccess={() => router.flushAll()}>
            {({ processing }) => (
                <Button
                    variant="ghost"
                    type="submit"
                    isDisabled={processing}
                    isPending={processing}
                    className="w-full justify-start text-foreground/75"
                >
                    {processing ? (
                        <Spinner color="current" size="sm" aria-label="Saindo" />
                    ) : (
                        <LogOut className="size-4" aria-hidden="true" />
                    )}
                    Sair
                </Button>
            )}
        </Form>
    );
}
