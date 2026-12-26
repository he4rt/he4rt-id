import { Form, router } from '@inertiajs/react';
import { StatusBadge } from '@/components/data-display/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { SubmitButton } from '@/components/forms/submit-button';
import { Typography } from '@/components/ui/typography';
import type { AccountPage } from '../../../../lib/types';
import { panelUrls } from '../../../../lib/urls';

export function EmailSection({ account }: AccountPage) {
    return (
        <FormSection
            title="Confirmação do e-mail"
            description="Um app só recebe seu e-mail se ele estiver confirmado e você permitir. Para entrar no ID, a confirmação não é necessária."
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                    <Typography.Paragraph className="wrap-anywhere">{account.email}</Typography.Paragraph>
                    <StatusBadge status={account.emailVerified ? 'success' : 'warning'}>
                        {account.emailVerified ? 'Confirmado' : 'Ainda não confirmado'}
                    </StatusBadge>
                </div>
                {!account.emailVerified && (
                    <Form action={panelUrls.verifyEmail()} method="post" onSuccess={() => router.flushAll()}>
                        <SubmitButton variant="secondary" className="min-h-11">
                            Enviar link
                        </SubmitButton>
                    </Form>
                )}
            </div>
        </FormSection>
    );
}
