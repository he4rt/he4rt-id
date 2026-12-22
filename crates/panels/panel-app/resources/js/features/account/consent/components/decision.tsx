import { Form } from '@inertiajs/react';
import { useState } from 'react';
import { SubmitButton } from '@/components/forms/submit-button';
import { Typography } from '@/components/ui/typography';
import { urls } from '../urls';
import type { Confirmation } from '../types';

export function Decision({ tx, reauth }: Pick<Confirmation, 'tx' | 'reauth'>) {
    const [pending, setPending] = useState<string>();
    const [failed, setFailed] = useState(false);
    function failure() {
        setFailed(true);
        return false;
    }
    return (
        <div className="flex flex-wrap-reverse gap-2">
            {['deny', reauth ? 'reauth' : 'allow'].map((choice) => (
                <Form
                    key={choice}
                    action={urls.decide()}
                    method="post"
                    className="grow"
                    transform={() => ({ tx, choice })}
                    onBefore={() => !pending && !failed}
                    onStart={() => setPending(choice)}
                    onFinish={() => setPending(undefined)}
                    onError={failure}
                    onHttpException={failure}
                    onNetworkError={failure}
                >
                    <SubmitButton
                        name="choice"
                        value={choice}
                        fullWidth
                        className="min-h-11"
                        variant={choice === 'deny' ? 'secondary' : 'primary'}
                        processing={pending === choice}
                        isDisabled={!!pending || failed}
                    >
                        {choice === 'deny' ? 'Recusar' : reauth ? 'Entrar novamente' : 'Permitir acesso'}
                    </SubmitButton>
                </Form>
            ))}
            {failed && (
                <Typography.Paragraph role="alert" size="sm" className="w-full text-danger">
                    Não foi possível confirmar a decisão. Volte à aplicação e inicie um novo acesso.
                </Typography.Paragraph>
            )}
        </div>
    );
}
