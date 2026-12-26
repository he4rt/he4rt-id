import { useDirectoryItem } from '../../../../hooks/use-directory-item';
import { Form, Link, router } from '@inertiajs/react';
import { ChevronRight, SearchX, Users } from 'lucide-react';
import { useState } from 'react';
import { TeamAvatar } from '@/components/data-display/team-avatar';
import { EmptyState } from '@/components/feedback/empty-state';
import { SubmitButton } from '@/components/forms/submit-button';
import { ResultsPagination } from '@/components/navigation/results-pagination';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SearchField } from '@/components/ui/search-field';
import { Typography } from '@/components/ui/typography';
import type { DirectoryProps } from '../types';
import { teamUrls } from '../urls';

const options = {
    only: ['teams', 'page', 'pageSize', 'total', 'search', 'status'],
    preserveState: true,
    preserveScroll: true,
};

export function TeamDirectory({ search, teams, page, pageSize, total }: DirectoryProps) {
    const item = useDirectoryItem('teams/show');
    const [pending, setPending] = useState(false);

    function changePage(page: number) {
        if (pending) return;
        router.get(
            teamUrls.index(),
            { search, page },
            {
                ...options,
                onStart: () => setPending(true),
                onFinish: () => setPending(false),
            },
        );
    }

    return (
        <Card className="ds-panel-padding min-w-0 gap-4 border border-border shadow-none">
            <Form
                key={search}
                action={teamUrls.index()}
                options={options}
                className="min-w-0"
                onStart={() => setPending(true)}
                onFinish={() => setPending(false)}
            >
                <div className="flex min-w-0 items-end gap-2">
                    <SearchField name="search" defaultValue={search} className="min-w-0 flex-1" isReadOnly={pending}>
                        <Label>Buscar equipes</Label>
                        <SearchField.Group className="min-h-10">
                            <SearchField.SearchIcon />
                            <SearchField.Input
                                className="min-w-0 text-base md:text-sm"
                                placeholder="Ex. Produto"
                                maxLength={255}
                            />
                            <SearchField.ClearButton aria-label="Limpar campo de busca" />
                        </SearchField.Group>
                    </SearchField>
                    <SubmitButton variant="secondary" isDisabled={pending}>
                        Buscar
                    </SubmitButton>
                </div>
            </Form>
            {!teams.length ? (
                search || total ? (
                    <EmptyState
                        icon={SearchX}
                        title="Nenhuma equipe encontrada"
                        description="Tente outro termo ou volte à lista completa."
                        action={
                            <Link href={teamUrls.index()} prefetch className={buttonVariants({ variant: 'secondary' })}>
                                Ver todas as equipes
                            </Link>
                        }
                    />
                ) : (
                    <EmptyState
                        icon={Users}
                        title="Nenhuma equipe cadastrada"
                        description="Crie a primeira equipe e escolha uma conta para ser proprietária."
                    />
                )
            ) : (
                <ul className="min-w-0 divide-y divide-border">
                    {teams.map(({ team, ownerEmail, memberCount }) => (
                        <li key={team.id}>
                            <Link
                                {...item(team.id)}
                                href={teamUrls.show(team.id)}
                                prefetch
                                className="group flex min-w-0 items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-default/60 focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
                            >
                                <TeamAvatar team={team} />
                                <div className="grid min-w-0 flex-1 gap-1 md:grid-cols-[1fr_1fr_auto] md:items-center md:gap-4">
                                    <div className="min-w-0">
                                        <Typography.Heading
                                            level={2}
                                            truncate
                                            title={team.name}
                                            className="group-hover:text-accent"
                                        >
                                            {team.name}
                                        </Typography.Heading>
                                        <Typography.Paragraph size="sm" color="muted" truncate title={team.slug}>
                                            {team.slug}
                                        </Typography.Paragraph>
                                    </div>
                                    <div className="min-w-0">
                                        <Typography.Paragraph size="xs" color="muted">
                                            Proprietário
                                        </Typography.Paragraph>
                                        <Typography.Paragraph size="sm" truncate title={ownerEmail}>
                                            {ownerEmail}
                                        </Typography.Paragraph>
                                    </div>
                                    <Typography.Paragraph size="sm" color="muted" className="tabular-nums">
                                        {memberCount === 1 ? '1 membro' : `${memberCount} membros`}
                                    </Typography.Paragraph>
                                </div>
                                <ChevronRight
                                    aria-hidden="true"
                                    className="size-4 shrink-0 text-muted group-hover:text-accent"
                                />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
            {total > pageSize && teams.length > 0 && (
                <div inert={pending} aria-busy={pending}>
                    <ResultsPagination
                        page={page}
                        pageSize={pageSize}
                        total={total}
                        onPageChange={changePage}
                        label="Páginas de equipes"
                    />
                </div>
            )}
        </Card>
    );
}
