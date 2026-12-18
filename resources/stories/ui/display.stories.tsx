import type { Meta, StoryObj } from '@storybook/react-vite';
import { Typography } from '@/components/ui/typography';
import { Bell, Check, Clock, Pause } from 'lucide-react';
import { useState } from 'react';

import { Avatar } from '@/components/ui/avatar';
import { AvatarGroup } from '@/components/ui/avatar-group';
import { Badge } from '@/components/ui/badge';
import { Chip } from '@/components/ui/chip';
import { Table, type SortDescriptor } from '@/components/ui/table';

const meta = { title: 'Primitivos/Dados e mídia' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const members = [
    { name: 'Lia Martins', initials: 'LM', team: 'Conteúdo', active: true },
    { name: 'Ana Silva', initials: 'AS', team: 'Engenharia', active: true },
    { name: 'Rafael Castro', initials: 'RC', team: 'Produto', active: false },
    { name: 'João dos Santos de Oliveira e Albuquerque', initials: 'JA', team: 'Operações', active: true },
];
export const Team: Story = {
    name: 'Avatar · AvatarGroup',
    render: () => (
        <div className="flex flex-wrap items-center gap-6">
            <Avatar size="lg" aria-label="Lia Martins">
                <Avatar.Fallback>LM</Avatar.Fallback>
            </Avatar>
            <AvatarGroup aria-label="Equipe do projeto">
                {members.map((member) => (
                    <Avatar key={member.name} aria-label={member.name} title={member.name}>
                        <Avatar.Fallback>{member.initials}</Avatar.Fallback>
                    </Avatar>
                ))}
            </AvatarGroup>
        </div>
    ),
};
export const Notifications: Story = {
    name: 'Badge · Contadores',
    render: () => (
        <div className="flex items-center gap-8">
            <Badge.Anchor>
                <Bell className="size-6" aria-label="Notificações" />
                <Badge color="danger" size="sm">
                    4
                </Badge>
            </Badge.Anchor>
            <Badge.Anchor>
                <Avatar aria-label="Lia Martins">
                    <Avatar.Fallback>LM</Avatar.Fallback>
                </Avatar>
                <Badge color="accent" size="sm">
                    12
                </Badge>
            </Badge.Anchor>
        </div>
    ),
};
export const Lifecycle: Story = {
    name: 'Chip · Estados',
    render: () => (
        <div className="flex flex-wrap items-center gap-3">
            <Chip>Rascunho</Chip>
            <Chip color="accent">
                <Clock className="size-3.5" />
                Agendado
            </Chip>
            <Chip color="success">
                <Check className="size-3.5" />
                Publicado
            </Chip>
            <Chip color="warning">
                <Pause className="size-3.5" />
                Pausado
            </Chip>
            <Chip color="danger">Expirado</Chip>
        </div>
    ),
};
export const Directory: Story = {
    name: 'Table · Ordenação por nome',
    render: function MemberTable() {
        const [sort, setSort] = useState<SortDescriptor>({ column: 'name', direction: 'ascending' });
        const ordered = [...members].sort(
            (a, b) => a.name.localeCompare(b.name, 'pt-BR') * (sort.direction === 'ascending' ? 1 : -1),
        );
        return (
            <Table>
                <Table.ScrollContainer>
                    <Table.Content
                        aria-label="Equipe"
                        className="min-w-lg"
                        sortDescriptor={sort}
                        onSortChange={setSort}
                    >
                        <Table.Header>
                            <Table.Column allowsSorting isRowHeader id="name">
                                {({ sortDirection }) => (
                                    <Table.SortableColumnHeader sortDirection={sortDirection}>
                                        Nome
                                    </Table.SortableColumnHeader>
                                )}
                            </Table.Column>
                            <Table.Column>Equipe</Table.Column>
                            <Table.Column>Acesso</Table.Column>
                        </Table.Header>
                        <Table.Body>
                            {ordered.map((member) => (
                                <Table.Row key={member.name} id={member.name}>
                                    <Table.Cell>
                                        <Typography.Paragraph
                                            size="sm"
                                            truncate
                                            className="max-w-52"
                                            title={member.name}
                                        >
                                            {member.name}
                                        </Typography.Paragraph>
                                    </Table.Cell>
                                    <Table.Cell>
                                        <Typography.Paragraph size="sm">{member.team}</Typography.Paragraph>
                                    </Table.Cell>
                                    <Table.Cell>
                                        <Chip color={member.active ? 'success' : 'warning'} size="sm">
                                            {member.active ? 'Ativo' : 'Pendente'}
                                        </Chip>
                                    </Table.Cell>
                                </Table.Row>
                            ))}
                        </Table.Body>
                    </Table.Content>
                </Table.ScrollContainer>
            </Table>
        );
    },
};
