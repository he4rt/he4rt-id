import { Form, router } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { SubmitButton } from '@/components/forms/submit-button';
import { panelUrls } from '../lib/urls';

export function LogoutForm() {
    return (
        <Form action={panelUrls.logout()} method="post" onSuccess={() => router.flushAll()}>
            <SubmitButton
                variant="ghost"
                className="w-full justify-start text-foreground/75"
                pendingLabel="Saindo"
                icon={<LogOut className="size-4" aria-hidden="true" />}
                iconPosition="start"
            >
                Sair
            </SubmitButton>
        </Form>
    );
}
