import { Form } from '@inertiajs/react';
import { SubmitButton } from '@/components/forms/submit-button';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { AccountLayout } from '../../../../layouts/account-layout';
import { panelUrls } from '../../../../lib/urls';
import { Decision } from '../components/decision';
import type { AddressRequest } from '../types';
import { urls } from '../urls';

export default function Address({ application, email, tx }: AddressRequest) {
    return (
        <AccountLayout
            title="Confirme seu e-mail"
            description={`${application} pediu seu e-mail, e o ID só compartilha um endereço confirmado. Abra o link que você receber e continue de onde parou.`}
        >
            <div className="mb-6 rounded-lg border border-border p-4">
                <Typography.Paragraph size="xs" color="muted">
                    Seu e-mail
                </Typography.Paragraph>
                <Typography.Paragraph className="font-semibold wrap-anywhere">{email}</Typography.Paragraph>
            </div>
            <div className="grid gap-2">
                <Form action={panelUrls.verifyEmail()} method="post" transform={() => ({ tx })}>
                    <SubmitButton fullWidth className="min-h-11">
                        Enviar link
                    </SubmitButton>
                </Form>
                <Link
                    href={urls.resume(tx)}
                    className={buttonVariants({ variant: 'secondary', fullWidth: true, className: 'min-h-11' })}
                >
                    Já confirmei
                </Link>
                <Decision tx={tx} />
            </div>
        </AccountLayout>
    );
}
