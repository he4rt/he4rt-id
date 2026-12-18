import type { Meta, StoryObj } from '@storybook/react-vite';
import { Activity, ShieldCheck, Users } from 'lucide-react';

import { MetricCard } from '@/components/data-display/metric-card';

const meta = {
    title: 'Padrões/MetricCard',
    component: MetricCard,
    args: { title: 'Contas cadastradas', value: '1.248', icon: Users, description: '32 novas contas neste mês' },
    argTypes: { icon: { control: false } },
} satisfies Meta<typeof MetricCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Summary: Story = {
    name: 'Resumo',
    render: (props) => (
        <div className="max-w-sm">
            <MetricCard {...props} />
        </div>
    ),
};

export const Grid: Story = {
    name: 'Indicadores',
    render: (props) => (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4 md:grid-cols-3">
            <MetricCard {...props} />
            <MetricCard title="Contas verificadas" value="1.142" icon={ShieldCheck} description="91,5% do total" />
            <MetricCard title="Acessos" value="3.904" icon={Activity} description="Nos últimos 30 dias" />
        </div>
    ),
};
