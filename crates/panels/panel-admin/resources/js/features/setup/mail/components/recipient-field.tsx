import { useEffect, useState } from 'react';
import { FieldFeedback, useField } from '@/components/forms/field-feedback';
import { ComboBox } from '@/components/ui/combo-box';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ListBox } from '@/components/ui/list-box';
import { Typography } from '@/components/ui/typography';
import type { Recipient } from '../types';
import { mailUrls } from '../urls';

export function RecipientField({ recipient }: { recipient: string }) {
    const field = useField('recipient');
    const [value, setValue] = useState(recipient);
    const [result, setResult] = useState<{ query: string; users: Recipient[] | null }>();
    const query = value.trim();
    const showSelf = !query || query === recipient;
    const selected = result?.users?.find((user) => user.email === query);
    const searching = query.length >= 2 && !showSelf && !selected;
    const users = result?.query === query ? result.users : undefined;
    const suggestions = showSelf ? [{ name: 'Meu e-mail', email: recipient }] : selected ? [selected] : (users ?? []);

    useEffect(() => {
        if (!searching) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const response = await fetch(mailUrls.recipients(query), {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (!response.ok) throw new Error();
                setResult({ query, users: await response.json() });
            } catch {
                if (!controller.signal.aborted) setResult({ query, users: null });
            }
        }, 250);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, searching]);

    return (
        <ComboBox
            name="recipient"
            autoFocus
            allowsCustomValue
            allowsEmptyCollection
            isRequired
            isReadOnly={field.processing}
            isInvalid={Boolean(field.error)}
            validationBehavior="aria"
            variant="secondary"
            menuTrigger="input"
            inputValue={value}
            items={suggestions}
            onInputChange={(text) => {
                field.clearError();
                setValue(text);
            }}
            className="min-w-0 gap-1.5"
        >
            <Label>Destinatário</Label>
            <ComboBox.InputGroup className="min-h-12">
                <Input autoComplete="off" className="min-w-0 text-base" maxLength={255} placeholder="Nome ou e-mail" />
                <ComboBox.Trigger aria-label="Buscar usuário" className="size-11" />
            </ComboBox.InputGroup>
            <FieldFeedback error={field.error} hint="Busque um usuário pelo nome ou digite um e-mail." />
            <ComboBox.Popover className="w-(--trigger-width)">
                <ListBox
                    className="max-h-[32dvh] overflow-y-auto"
                    renderEmptyState={() => (
                        <Typography.Paragraph size="sm" color="muted" className="p-2">
                            {searchFeedback(query, users)}
                        </Typography.Paragraph>
                    )}
                >
                    {(user: Recipient) => (
                        <ListBox.Item id={user.email} textValue={user.email} className="min-h-11">
                            <div className="grid min-w-0">
                                <Typography.Paragraph size="sm" title={user.name} truncate>
                                    {user.name}
                                </Typography.Paragraph>
                                <Typography.Paragraph size="xs" color="muted" title={user.email} truncate>
                                    {user.email}
                                </Typography.Paragraph>
                            </div>
                        </ListBox.Item>
                    )}
                </ListBox>
            </ComboBox.Popover>
        </ComboBox>
    );
}

function searchFeedback(query: string, users: Recipient[] | null | undefined) {
    if (query.length < 2) return 'Digite pelo menos dois caracteres para buscar.';
    if (users === undefined) return 'Buscando usuários…';
    if (users === null) return 'Busca indisponível. Digite o e-mail completo.';
    return 'Nenhum usuário encontrado. Você pode usar um e-mail completo.';
}
