import { Form, router } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { SubmitButton } from '@/components/forms/submit-button';
import { panelUrls } from '../lib/urls';

export function LogoutForm({ centered = false }: { centered?: boolean }) {
    return (
        <Form action={panelUrls.logout()} method="post" onSuccess={() => router.flushAll()}>
            <SubmitButton
                variant="ghost"
                className={`w-full text-foreground/75 ${centered ? 'min-h-11 justify-center' : 'justify-start'}`}
                pendingLabel="Saindo"
                icon={<LogOut className="size-4" aria-hidden="true" />}
                iconPosition="start"
            >
                Sair
            </SubmitButton>
        </Form>
    );
}
