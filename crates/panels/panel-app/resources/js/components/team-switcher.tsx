import { Link, router } from '@inertiajs/react';
import { Check, ChevronsUpDown, Plus, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { TeamAvatar } from '@/components/data-display/team-avatar';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';
import { Header } from '@/components/ui/header';
import { Menu } from '@/components/ui/menu';
import { MenuItem } from '@/components/ui/menu-item';
import { MenuSection } from '@/components/ui/menu-section';
import { Typography, typographyVariants } from '@/components/ui/typography';
import type { AccountPage } from '../lib/types';
import { panelUrls } from '../lib/urls';

export function TeamSwitcher({ account: { teams, currentTeam } }: AccountPage) {
    const [pending, setPending] = useState(false);
    if (!currentTeam) {
        return (
            <Link href={panelUrls.createTeam()} prefetch className={buttonVariants({ variant: 'secondary' })}>
                <Plus aria-hidden="true" className="size-4" /> Criar equipe
            </Link>
        );
    }
    function choose(key: string | number) {
        if (pending || !currentTeam) return;
        if (key === 'create') return router.visit(panelUrls.createTeam());
        if (key === 'manage') return router.visit(panelUrls.team(currentTeam.id));
        const id = Number(key);
        if (id === currentTeam.id) return;
        setPending(true);
        router.flushAll();
        router.put(
            panelUrls.switchTeam(id),
            {},
            {
                preserveState: false,
                onSuccess: () => router.flushAll(),
                onFinish: () => setPending(false),
            },
        );
    }
    return (
        <Dropdown>
            <Button
                variant="outline"
                aria-label={`Trocar equipe, atual: ${currentTeam.name}`}
                isPending={pending}
                className="h-15 w-full min-w-0 justify-start gap-2 rounded-xl border-border px-2.5"
            >
                <TeamAvatar team={currentTeam} />
                <span className="grid min-w-0 flex-1 gap-0.5 text-left">
                    <span
                        className={typographyVariants({ type: 'body-sm', weight: 'semibold', truncate: true }).base()}
                        title={currentTeam.name}
                    >
                        {currentTeam.name}
                    </span>
                    <span
                        className={typographyVariants({
                            type: 'body-xs',
                            weight: 'normal',
                            color: 'muted',
                            truncate: true,
                        }).base()}
                        title={currentTeam.slug}
                    >
                        {currentTeam.slug}
                    </span>
                </span>
                <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-muted" />
            </Button>
            <Dropdown.Popover
                placement="bottom start"
                className="max-h-[min(28rem,60dvh)] w-[max(16rem,var(--trigger-width))] max-w-[calc(100vw-2rem)] overflow-y-auto"
            >
                <Menu aria-label="Equipes" onAction={choose}>
                    <MenuSection>
                        <Header>Suas equipes</Header>
                        {teams.map((team) => (
                            <MenuItem
                                key={team.id}
                                id={team.id}
                                textValue={team.name}
                                className="min-h-12 min-w-0 gap-2"
                            >
                                <TeamAvatar team={team} />
                                <div className="min-w-0 flex-1">
                                    <Typography.Paragraph size="sm" truncate title={team.name}>
                                        {team.name}
                                    </Typography.Paragraph>
                                    <Typography.Paragraph size="xs" color="muted" truncate title={team.slug}>
                                        {team.slug}
                                    </Typography.Paragraph>
                                </div>
                                {team.id === currentTeam.id && (
                                    <Check aria-label="Equipe atual" className="size-4 text-accent" />
                                )}
                            </MenuItem>
                        ))}
                    </MenuSection>
                    <MenuSection className="mt-1 border-t border-border pt-1">
                        <MenuItem id="manage" textValue="Ver equipe" className="min-h-11 gap-2">
                            <Settings2 aria-hidden="true" className="size-4" />
                            Ver equipe
                        </MenuItem>
                        <MenuItem id="create" textValue="Criar equipe" className="min-h-11 gap-2">
                            <Plus aria-hidden="true" className="size-4" />
                            Criar equipe
                        </MenuItem>
                    </MenuSection>
                </Menu>
            </Dropdown.Popover>
        </Dropdown>
    );
}
