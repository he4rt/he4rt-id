import type { DataTableColumn } from '@/components/data-display/data-table';
import { StatusBadge } from '@/components/data-display/status-badge';
import { Typography } from '@/components/ui/typography';

export interface Account {
    id: string;
    name: string;
    email: string;
    role: string;
    status: 'Ativa' | 'Pendente' | 'Suspensa';
    sessions: number;
}

export const accounts: Account[] = [
    {
        id: 'a17',
        name: 'Luísa Carvalho',
        email: 'luisa@example.com',
        role: 'Administração',
        status: 'Ativa',
        sessions: 21,
    },
    { id: 'a12', name: 'André Vieira', email: 'andre@example.com', role: 'Edição', status: 'Ativa', sessions: 4 },
    { id: 'a32', name: 'Rita Azevedo', email: 'rita@example.com', role: 'Leitura', status: 'Pendente', sessions: 0 },
    { id: 'a65', name: 'Bruna Sá', email: 'bruna@example.com', role: 'Edição', status: 'Suspensa', sessions: 3 },
    { id: 'a42', name: 'Danilo Pires', email: 'danilo@example.com', role: 'Leitura', status: 'Ativa', sessions: 11 },
    {
        id: 'a93',
        name: 'Yara Ribeiro',
        email: 'yara@example.com',
        role: 'Administração',
        status: 'Ativa',
        sessions: 15,
    },
    { id: 'a18', name: 'Olavo Cunha', email: 'olavo@example.com', role: 'Leitura', status: 'Pendente', sessions: 0 },
];

const colors = { Ativa: 'success', Pendente: 'warning', Suspensa: 'danger' } as const;

export const columns: DataTableColumn<Account>[] = [
    {
        id: 'name',
        label: 'Pessoa',
        sortValue: ({ name }) => name,
        render: ({ name, email }) => (
            <div className="max-w-56">
                <Typography.Paragraph size="sm" weight="medium" truncate title={name}>
                    {name}
                </Typography.Paragraph>
                <Typography.Paragraph size="xs" color="muted" truncate title={email}>
                    {email}
                </Typography.Paragraph>
            </div>
        ),
    },
    {
        id: 'role',
        label: 'Permissão',
        sortValue: ({ role }) => role,
        render: ({ role }) => <Typography.Paragraph size="sm">{role}</Typography.Paragraph>,
    },
    {
        id: 'status',
        label: 'Situação',
        sortValue: ({ status }) => status,
        render: ({ status }) => <StatusBadge status={colors[status]}>{status}</StatusBadge>,
    },
    {
        id: 'sessions',
        label: 'Acessos',
        sortValue: ({ sessions }) => sessions,
        render: ({ sessions }) => (
            <Typography.Paragraph size="sm" className="tabular-nums">
                {sessions}
            </Typography.Paragraph>
        ),
    },
];

export function searchText({ name, email }: Account) {
    return `${name} ${email}`;
}
