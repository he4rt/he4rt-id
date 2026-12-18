import { Button, Card, Input, Label, TextField } from '@heroui/react';
import { Form, Link } from '@inertiajs/react';
import { useState } from 'react';
import { flagUrls } from '../urls';
import type { FeatureFlagsProps } from '../types';
import { FlagRow } from './flag-row';

export function FlagList({
    flags,
    target,
    selectedUser,
    status,
}: Pick<FeatureFlagsProps, 'flags' | 'target' | 'selectedUser' | 'status'>) {
    const [query, setQuery] = useState('');
    const search = query.trim().toLowerCase();
    const matches = flags.filter((flag) => flag.name.toLowerCase().includes(search));
    const groups = Map.groupBy(matches, (flag) => flag.name.split('.')[0]);
    const account = selectedUser && `${selectedUser.name} · ${selectedUser.email} (#${selectedUser.id})`;

    return (
        <>
            <div className="mt-6 grid items-start gap-4 md:grid-cols-[2fr_3fr]">
                <TextField value={query} onChange={setQuery} type="search" className="min-w-0">
                    <Label>Filtrar por nome</Label>
                    <Input className="w-full text-base md:text-sm" placeholder="Nome da flag" />
                </TextField>
                <Form
                    key={target}
                    action={flagUrls.index()}
                    className="min-w-0"
                    options={{
                        only: ['target', 'selectedUser', 'flags', 'status'],
                        preserveScroll: true,
                        preserveState: true,
                    }}
                >
                    {({ processing }) => (
                        <>
                            <div className="flex items-end gap-2">
                                <TextField name="target" defaultValue={target} className="min-w-0 flex-1">
                                    <Label>Usuário</Label>
                                    <Input
                                        className="w-full text-base md:text-sm"
                                        placeholder="E-mail completo ou ID"
                                    />
                                </TextField>
                                <Button type="submit" isDisabled={processing}>
                                    Buscar
                                </Button>
                            </div>
                            <div className="mt-1 flex min-h-5 gap-2 text-sm" role="status">
                                <span className="min-w-0 truncate" title={account ?? undefined}>
                                    {account ??
                                        (target
                                            ? 'Usuário não encontrado.'
                                            : 'Busque uma conta para editar flags individuais.')}
                                </span>
                                {target && (
                                    <Link
                                        prefetch
                                        href={flagUrls.index()}
                                        preserveScroll
                                        preserveState
                                        only={['target', 'selectedUser', 'flags', 'status']}
                                        className="text-accent underline"
                                    >
                                        Limpar
                                    </Link>
                                )}
                            </div>
                        </>
                    )}
                </Form>
            </div>
            <p role="status" className="mt-2 mb-3 min-h-5 text-sm text-foreground">
                {status}
            </p>
            {!matches.length && (
                <p role="status" className="py-6 text-muted">
                    {flags.length ? 'Nenhuma flag corresponde à busca.' : 'Nenhuma flag cadastrada.'}
                </p>
            )}
            {[...groups].map(([namespace, group]) => (
                <section key={namespace} className="mb-6">
                    <h2 className="mb-2 truncate font-semibold" title={namespace}>
                        {namespace}
                    </h2>
                    <Card className="divide-y divide-border gap-0 border border-border p-0 shadow-none">
                        {group.map((flag) => (
                            <FlagRow key={flag.name} flag={flag} userId={selectedUser?.id} />
                        ))}
                    </Card>
                </section>
            ))}
        </>
    );
}
