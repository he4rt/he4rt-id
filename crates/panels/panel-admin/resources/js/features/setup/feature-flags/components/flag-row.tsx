import { Button, Chip, Input, Label, TextField } from '@heroui/react';
import { Form, router } from '@inertiajs/react';
import type { FeatureFlag } from '../types';
import { flagUrls } from '../urls';

const descriptions: Record<string, string> = {
    'accounts.registration': 'Permite novos cadastros públicos. Ativa por padrão.',
    'panel_app.compact_dashboard': 'Exibe a versão compacta do painel. Inativa por padrão.',
};

export function FlagRow({ flag, userId }: { flag: FeatureFlag; userId?: number }) {
    const targetId = flag.scope.value === 'user' ? userId : undefined;
    const available = flag.scope.value === 'global' || targetId !== undefined;
    const isDefault = flag.value === undefined;
    const active = !isDefault && flag.value !== false;
    const variant = flag.rich && active ? JSON.stringify(flag.value) : undefined;
    const description = Object.hasOwn(descriptions, flag.name) && descriptions[flag.name];

    return (
        <article className="min-w-0 px-4 pt-4 pb-1 sm:px-5 sm:pt-5">
            <div className="flex items-center gap-2">
                <h3 className="min-w-0 truncate font-mono text-sm font-semibold" title={flag.name}>
                    {flag.name}
                </h3>
                {available && (
                    <Chip size="sm" color={active ? 'success' : 'default'}>
                        {isDefault ? 'Padrão' : active ? 'Ativa' : 'Inativa'}
                    </Chip>
                )}
            </div>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            {available ? (
                <Form
                    key={targetId}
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
                                    <Button type="submit" name="operation" value="variant" isDisabled={processing}>
                                        Aplicar
                                    </Button>
                                </div>
                            )}
                            {flag.rich && (
                                <p role="alert" className="min-h-5 text-sm text-danger">
                                    {errors.value}
                                </p>
                            )}
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-medium">
                                    {flag.scope.label}
                                    {targetId !== undefined && ` #${targetId}`}
                                </span>
                                <div className="flex flex-wrap gap-1">
                                    {!flag.rich && (
                                        <Button
                                            size="sm"
                                            type="submit"
                                            variant="secondary"
                                            name="operation"
                                            value="activate"
                                            isDisabled={processing || flag.value === true}
                                        >
                                            Ativar
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        type="submit"
                                        variant="secondary"
                                        name="operation"
                                        value="deactivate"
                                        isDisabled={processing || flag.value === false}
                                    >
                                        Desativar
                                    </Button>
                                    <Button
                                        size="sm"
                                        type="submit"
                                        variant="ghost"
                                        name="operation"
                                        value="forget"
                                        isDisabled={processing || isDefault}
                                    >
                                        Restaurar padrão
                                    </Button>
                                </div>
                            </div>
                            <p role="alert" className="min-h-5 text-sm text-danger">
                                {errors.name || errors.user_id || errors.operation}
                            </p>
                        </>
                    )}
                </Form>
            ) : (
                <p className="mt-3 mb-4 text-sm font-medium">
                    {flag.scope.value === 'user'
                        ? 'Selecione um usuário para consultar ou editar esta flag.'
                        : 'Este escopo não permite edição pelo painel.'}
                </p>
            )}
        </article>
    );
}
