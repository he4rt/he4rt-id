import type { Meta, StoryObj } from '@storybook/react-vite';
import { Clock, ListFilter, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { DataTable } from '@/components/data-display/data-table';
import { MetricCard } from '@/components/data-display/metric-card';
import { PageHeader } from '@/components/layouts/page-header';
import { ToggleButton } from '@/components/ui/toggle-button';
import { accounts, columns, searchText } from './accounts';

const meta = { title: 'Padrões/Painel' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Team: Story = {
    name: 'Painel da equipe',
    render: function Dashboard() {
        const [pendingOnly, setPendingOnly] = useState(false);
        const active = accounts.filter(({ status }) => status === 'Ativa');
        const pending = accounts.filter(({ status }) => status === 'Pendente');
        return (
            <main className="grid min-w-0 grid-cols-1 gap-6">
                <PageHeader
                    eyebrow="Administração"
                    title="Equipe"
                    description="Acompanhe os acessos e confira quem ainda precisa aceitar o convite."
                    actions={
                        <ToggleButton isSelected={pendingOnly} onChange={setPendingOnly}>
                            <ListFilter aria-hidden="true" className="size-4" />
                            Somente pendentes
                        </ToggleButton>
                    }
                />
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4 md:grid-cols-3">
                    <MetricCard icon={Users} title="Total de contas" value={String(accounts.length)} />
                    <MetricCard icon={UserCheck} title="Contas ativas" value={String(active.length)} />
                    <MetricCard icon={Clock} title="Convites pendentes" value={String(pending.length)} />
                </div>
                <DataTable
                    title={pendingOnly ? 'Convites pendentes' : 'Contas da equipe'}
                    rows={pendingOnly ? pending : accounts}
                    columns={columns}
                    searchText={searchText}
                    searchLabel="Buscar nome ou e-mail"
                    pageSize={4}
                />
            </main>
        );
    },
    play: async ({ canvas, userEvent }) => {
        const toggle = canvas.getByRole('button', { name: 'Somente pendentes' });
        await userEvent.click(toggle);
        await expect(canvas.getByRole('grid', { name: 'Convites pendentes' })).toBeVisible();
        await expect(canvas.getAllByRole('rowheader')).toHaveLength(2);
        await userEvent.click(toggle);
        await expect(canvas.getByRole('grid', { name: 'Contas da equipe' })).toBeVisible();
    },
};
