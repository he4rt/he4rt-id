import { StatusAlert } from '@/components/feedback/status-alert';
import { EmptyState } from '@/components/feedback/empty-state';
import { SubmitButton } from '@/components/forms/submit-button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TextField } from '@/components/ui/text-field';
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
                                <SubmitButton processing={processing}>Buscar</SubmitButton>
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
            <div className="my-1 min-h-8">
                {status && (
                    <StatusAlert status="success" className="items-center gap-2 px-2 py-1 shadow-none">
                        {status}
                    </StatusAlert>
                )}
            </div>
            {!matches.length && (
                <div role="status">
                    <EmptyState
                        title={flags.length ? 'Nenhuma flag corresponde à busca.' : 'Nenhuma flag cadastrada.'}
                        description={
                            flags.length ? 'Confira o nome ou remova o filtro para ver todas as flags.' : undefined
                        }
                    />
                </div>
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
