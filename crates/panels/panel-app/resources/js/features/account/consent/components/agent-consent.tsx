import { Form } from '@inertiajs/react';
import { useState } from 'react';
import { SubmitButton } from '@/components/forms/submit-button';
import { Checkbox } from '@/components/ui/checkbox';
import { Typography } from '@/components/ui/typography';
import type { AgentConfirmation } from '../types';
import { urls } from '../urls';

export function AgentConsent({ agent, destination, email, flow }: AgentConfirmation) {
    const [failed, setFailed] = useState(false);
    function failure() {
        setFailed(true);
        return false;
    }
    return (
        <div className="grid gap-4">
            <dl className="grid gap-3 rounded-lg border border-border p-4">
                {(
                    [
                        ['Agente', agent],
                        ['Retorno', destination],
                        ['Sua conta', email],
                    ] as const
                ).map(([label, value]) => (
                    <div key={label}>
                        <dt>
                            <Typography.Paragraph color="muted" size="xs">
                                {label}
                            </Typography.Paragraph>
                        </dt>
                        <dd className="wrap-anywhere font-medium">
                            <bdi>{value}</bdi>
                        </dd>
                    </div>
                ))}
            </dl>
            <Typography.Paragraph size="sm">
                Por até 30 dias, o agente poderá consultar seu nome, ID, conexões e dados dos seus apps. Você pode
                desconectá-lo em Minha conta.
            </Typography.Paragraph>
            <Form
                action={urls.agent()}
                method="post"
                onError={failure}
                onHttpException={failure}
                onNetworkError={failure}
            >
                {({ processing }) => (
                    <>
                        <input type="hidden" name="flow" value={flow} />
                        <Typography.Heading level={2} className="mb-1">
                            Permissões opcionais
                        </Typography.Heading>
                        {(
                            [
                                ['edit_apps', 'Editar e publicar as páginas dos meus apps'],
                                ['revoke_connections', 'Retirar o acesso de apps conectados'],
                            ] as const
                        ).map(([name, label]) => (
                            <Checkbox key={name} name={name} value="1" isReadOnly={processing} className="min-h-11">
                                <Checkbox.Content>
                                    <Checkbox.Control>
                                        <Checkbox.Indicator />
                                    </Checkbox.Control>
                                    {label}
                                </Checkbox.Content>
                            </Checkbox>
                        ))}
                        <div className="mt-4 flex flex-wrap-reverse gap-2">
                            <SubmitButton
                                name="choice"
                                value="deny"
                                variant="secondary"
                                className="min-h-11 grow"
                                isDisabled={failed}
                            >
                                Recusar
                            </SubmitButton>
                            <SubmitButton name="choice" value="allow" className="min-h-11 grow" isDisabled={failed}>
                                Conectar agente
                            </SubmitButton>
                        </div>
                        {failed && (
                            <Typography.Paragraph role="alert" className="text-danger" size="sm">
                                Volte ao agente e inicie uma nova conexão.
                            </Typography.Paragraph>
                        )}
                    </>
                )}
            </Form>
        </div>
    );
}
