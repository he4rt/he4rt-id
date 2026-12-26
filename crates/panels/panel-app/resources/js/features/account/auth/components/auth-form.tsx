import { Form, router } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { PasskeyButton } from '../../../../components/passkey-button';
import { panelUrls } from '../../../../lib/urls';
import { authUrls } from '../urls';

type AuthFormProps = {
    action: string;
    submit: string;
    allowPasskey?: boolean;
    children: ReactNode;
};

export function AuthForm({ action, submit, allowPasskey, children }: AuthFormProps) {
    const [passkeyPending, setPasskeyPending] = useState(false);

    return (
        <Form
            action={action}
            method="post"
            noValidate
            onBefore={() => !passkeyPending}
            onSuccess={() => router.flushAll()}
        >
            <FormFields>{children}</FormFields>
            <SubmitButton
                fullWidth
                isDisabled={passkeyPending}
                size="lg"
                className="account-submit mt-1 h-12"
                icon={<ArrowRight aria-hidden="true" className="account-arrow size-4" />}
            >
                {submit}
            </SubmitButton>
            {allowPasskey && (
                <div className="mt-3">
                    <PasskeyButton
                        mode="login"
                        optionsUrl={authUrls.passkeyOptions()}
                        verifyUrl={authUrls.verifyPasskey()}
                        pending={passkeyPending}
                        onPendingChange={setPasskeyPending}
                        onVerified={() => window.location.replace(panelUrls.home())}
                        secondary
                    />
                </div>
            )}
        </Form>
    );
}
