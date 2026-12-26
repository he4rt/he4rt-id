import { SearchField } from '@/components/ui/search-field';
import { linkVariants } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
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

const lookupProps = ['target', 'team', 'selectedUser', 'selectedTeam', 'flags', 'status'];

export function FlagList({
    flags,
    target,
    team,
    selectedUser,
    selectedTeam,
    status,
}: Pick<FeatureFlagsProps, 'flags' | 'target' | 'team' | 'selectedUser' | 'selectedTeam' | 'status'>) {
    const [query, setQuery] = useState('');
    const [userInput, setUserInput] = useState<string>();
    const [teamInput, setTeamInput] = useState<string>();
    const userChanged = userInput !== undefined && userInput !== target;
    const teamChanged = teamInput !== undefined && teamInput !== team;

    function resetLookup() {
        setUserInput(undefined);
        setTeamInput(undefined);
    }

    const search = query.trim().toLowerCase();
    const matches = flags.filter((flag) => flag.name.toLowerCase().includes(search));
    const groups = Map.groupBy(matches, (flag) => flag.name.split('.')[0]);
    const account = selectedUser && `${selectedUser.name} · ${selectedUser.email} (#${selectedUser.id})`;
    const teamLabel = selectedTeam && `${selectedTeam.name} · #${selectedTeam.id}`;

    return (
        <>
            <div className="mt-6 grid items-start gap-4 xl:grid-cols-[1fr_2.5fr]">
                <SearchField value={query} onChange={setQuery} className="min-w-0">
                    <Label>Filtrar por nome</Label>
                    <SearchField.Group className="min-h-10">
                        <SearchField.SearchIcon />
                        <SearchField.Input className="min-w-0 text-base md:text-sm" placeholder="Nome da flag" />
                        <SearchField.ClearButton aria-label="Limpar filtro" />
                    </SearchField.Group>
                </SearchField>
                <Form
                    onSuccess={resetLookup}
                    action={flagUrls.index()}
                    className="min-w-0"
                    options={{
                        only: lookupProps,
                        preserveScroll: true,
                        preserveState: true,
                    }}
                >
                    {({ processing }) => (
                        <>
                            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                                <TextField
                                    name="target"
                                    value={userInput ?? target}
                                    onChange={setUserInput}
                                    isReadOnly={processing}
                                    className="min-w-0"
                                >
                                    <Label>Usuário</Label>
                                    <Input
                                        className="w-full text-base md:text-sm"
                                        placeholder="E-mail completo ou ID"
                                    />
                                </TextField>
                                <TextField
                                    name="team"
                                    value={teamInput ?? team}
                                    onChange={setTeamInput}
                                    isReadOnly={processing}
                                    className="min-w-0"
                                >
                                    <Label>Equipe</Label>
                                    <Input className="w-full text-base md:text-sm" placeholder="Slug da equipe" />
                                </TextField>
                                <SubmitButton processing={processing}>Buscar</SubmitButton>
                            </div>
                            <div className="mt-2 flex min-h-10 items-start justify-between gap-2" role="status">
                                <div className="min-w-0">
                                    {!target && !team && !userChanged && !teamChanged && (
                                        <Typography.Paragraph size="sm" color="muted">
                                            Busque um usuário ou uma equipe para editar as flags correspondentes.
                                        </Typography.Paragraph>
                                    )}
                                    {userChanged ? (
                                        <Typography.Paragraph size="sm">
                                            Clique em Buscar para atualizar o usuário.
                                        </Typography.Paragraph>
                                    ) : (
                                        target && (
                                            <Typography.Paragraph size="sm" truncate title={account ?? undefined}>
                                                {account ?? 'Usuário não encontrado.'}
                                            </Typography.Paragraph>
                                        )
                                    )}
                                    {teamChanged ? (
                                        <Typography.Paragraph size="sm">
                                            Clique em Buscar para atualizar a equipe.
                                        </Typography.Paragraph>
                                    ) : (
                                        team && (
                                            <Typography.Paragraph size="sm" truncate title={teamLabel ?? undefined}>
                                                {teamLabel ?? 'Equipe não encontrada.'}
                                            </Typography.Paragraph>
                                        )
                                    )}
                                </div>
                                {(target || team) && (
                                    <Link
                                        prefetch
                                        href={flagUrls.index()}
                                        preserveScroll
                                        preserveState
                                        only={lookupProps}
                                        onSuccess={resetLookup}
                                        className={linkVariants().base({ className: 'text-accent underline' })}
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
                    <Typography.Heading level={2} className="mb-2" truncate title={namespace}>
                        {namespace}
                    </Typography.Heading>
                    <Card className="divide-y divide-border gap-0 border border-border p-0 shadow-none">
                        {group.map((flag) => (
                            <FlagRow
                                key={flag.name}
                                flag={flag}
                                changed={
                                    (flag.scope.value === 'user' && userChanged) ||
                                    (flag.scope.value === 'team' && teamChanged)
                                }
                                selectedUser={selectedUser}
                                selectedTeam={selectedTeam}
                            />
                        ))}
                    </Card>
                </section>
            ))}
        </>
    );
}
