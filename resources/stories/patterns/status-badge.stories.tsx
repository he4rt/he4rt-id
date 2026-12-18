import type { Meta, StoryObj } from '@storybook/react-vite';

import { StatusBadge } from '@/components/data-display/status-badge';

const meta = {
    title: 'Padrões/StatusBadge',
    component: StatusBadge,
    args: { status: 'success', children: 'Ativa' },
    argTypes: { status: { options: ['success', 'default', 'accent', 'warning', 'danger'], control: 'select' } },
} satisfies Meta<typeof StatusBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Account: Story = { name: 'Situação da conta' };

export const Variants: Story = {
    name: 'Ciclo de publicação',
    render: () => (
        <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status="default">Rascunho</StatusBadge>
            <StatusBadge status="accent">Em revisão</StatusBadge>
            <StatusBadge status="warning">Agendada</StatusBadge>
            <StatusBadge status="success">Publicada</StatusBadge>
            <StatusBadge status="danger">Rejeitada</StatusBadge>
        </div>
    ),
};
