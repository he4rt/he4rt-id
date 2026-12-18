import { ErrorMessage } from '@/components/ui/error-message';
import { Typography } from '@/components/ui/typography';
import { useState } from 'react';
import { StatusBadge } from '@/components/data-display/status-badge';
import { SubmitButton } from '@/components/forms/submit-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TextField } from '@/components/ui/text-field';
import { Form, router } from '@inertiajs/react';
import type { FeatureFlag } from '../types';
import { flagUrls } from '../urls';

const descriptions: Record<string, string> = {
    'accounts.registration': 'Permite novos cadastros públicos. Ativa por padrão.',
    'panel_app.compact_dashboard': 'Exibe a versão compacta do painel. Inativa por padrão.',
};

export function FlagRow({ flag, userId }: { flag: FeatureFlag; userId?: number }) {
    const [operation, setOperation] = useState('');
    const targetId = flag.scope.value === 'user' ? userId : undefined;
    const available = flag.scope.value === 'global' || targetId !== undefined;
    const isDefault = flag.value === undefined;
    const active = !isDefault && flag.value !== false;
    const variant = flag.rich && active ? JSON.stringify(flag.value) : undefined;
    const description = Object.hasOwn(descriptions, flag.name) && descriptions[flag.name];

    return (
        <article className="ds-panel-padding min-w-0 pb-1">
            <div className="flex items-center gap-2">
                <Typography.Heading level={3} className="min-w-0 font-mono" truncate title={flag.name}>
                    {flag.name}
                </Typography.Heading>
                {available && (
                    <StatusBadge status={active ? 'success' : 'default'}>
                        {isDefault ? 'Padrão' : active ? 'Ativa' : 'Inativa'}
                    </StatusBadge>
                )}
            </div>
            {description && (
                <Typography.Paragraph className="mt-1" size="sm" color="muted">
                    {description}
                </Typography.Paragraph>
            )}
            {available ? (
                <Form
                    key={targetId}
                    onSubmitCapture={({ nativeEvent }) => {
                        if (nativeEvent instanceof SubmitEvent && nativeEvent.submitter instanceof HTMLButtonElement) {
                            setOperation(nativeEvent.submitter.value);
                        }
                    }}
                    aria-label={flag.name}
                    method="post"
                    action={flagUrls.index()}
                    options={{ preserveScroll: true }}
                    transform={({ operation, value }) => ({
                        name: flag.name,
                        operation,
                        ...(targetId !== undefined && { user_id: targetId }),
                        ...(operation === 'variant' && { value }),
                    })}
                    onSuccess={() => router.flushAll()}
                >
                    {({ errors, processing }) => (
                        <>
                            {flag.rich && (
                                <div className="mt-3 flex items-end gap-2">
                                    <TextField
                                        key={variant}
                                        name="value"
                                        defaultValue={variant ?? ''}
                                        className="min-w-0 flex-1"
                                        isInvalid={!!errors.value}
                                    >
                                        <Label>Variante (JSON)</Label>
                                        <Input
                                            className="w-full font-mono text-base md:text-sm"
                                            placeholder='"controle"'
                                        />
                                    </TextField>
                                    <SubmitButton
                                        name="operation"
                                        value="variant"
                                        processing={processing && operation === 'variant'}
                                    >
                                        Aplicar
                                    </SubmitButton>
                                </div>
                            )}
                            {flag.rich && (
                                <ErrorMessage role="alert" className="block min-h-5 text-sm">
                                    {errors.value}
                                </ErrorMessage>
                            )}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <Typography.Paragraph size="sm" weight="medium">
                                    {flag.scope.label}
                                    {targetId !== undefined && ` #${targetId}`}
                                </Typography.Paragraph>
                                <div className="flex flex-wrap gap-1">
                                    {!flag.rich && (
                                        <SubmitButton
                                            size="sm"
                                            className="px-5"
                                            variant="secondary"
                                            name="operation"
                                            value="activate"
                                            processing={processing && operation === 'activate'}
                                            isDisabled={processing || flag.value === true}
                                        >
                                            Ativar
                                        </SubmitButton>
                                    )}
                                    <SubmitButton
                                        size="sm"
                                        className="px-5"
                                        variant="secondary"
                                        name="operation"
                                        value="deactivate"
                                        processing={processing && operation === 'deactivate'}
                                        isDisabled={processing || flag.value === false}
                                    >
                                        Desativar
                                    </SubmitButton>
                                    <SubmitButton
                                        size="sm"
                                        className="px-5"
                                        variant="ghost"
                                        name="operation"
                                        value="forget"
                                        processing={processing && operation === 'forget'}
                                        isDisabled={processing || isDefault}
                                    >
                                        Restaurar padrão
                                    </SubmitButton>
                                </div>
                            </div>
                            <ErrorMessage role="alert" className="block min-h-5 text-sm">
                                {errors.name || errors.user_id || errors.operation}
                            </ErrorMessage>
                        </>
                    )}
                </Form>
            ) : (
                <Typography.Paragraph className="mt-3 mb-4" size="sm" weight="medium">
                    {flag.scope.value === 'user'
                        ? 'Selecione um usuário para consultar ou editar esta flag.'
                        : 'Este escopo não permite edição pelo painel.'}
                </Typography.Paragraph>
            )}
        </article>
    );
}
