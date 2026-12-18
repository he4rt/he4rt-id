import type { Meta, StoryObj } from '@storybook/react-vite';
import { SearchX, Users } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { EmptyState } from '@/components/feedback/empty-state';
import { Button } from '@/components/ui/button';

const meta = {
    title: 'Padrões/EmptyState',
    component: EmptyState,
    args: { title: 'Nenhum convite pendente', description: 'Os próximos convites da equipe aparecerão aqui.' },
    argTypes: { icon: { control: false }, action: { control: false } },
} satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Inbox: Story = { name: 'Sem convites' };

export const Reset: Story = {
    name: 'Limpar filtros',
    render: function Filters() {
        const [filtered, setFiltered] = useState(true);
        return (
            <div className="min-h-64 rounded-xl border border-border bg-surface">
                {filtered ? (
                    <EmptyState
                        icon={SearchX}
                        title="Nenhuma conta suspensa"
                        description="Altere a situação da conta ou retire os filtros para ver a lista completa."
                        action={
                            <Button variant="secondary" onPress={() => setFiltered(false)}>
                                Limpar filtros
                            </Button>
                        }
                    />
                ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                        <div className="flex items-center gap-2">
                            <Users aria-hidden="true" className="size-5" />7 contas cadastradas
                        </div>
                        <Button variant="outline" onPress={() => setFiltered(true)}>
                            Ver suspensas
                        </Button>
                    </div>
                )}
            </div>
        );
    },
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Limpar filtros' }));
        await expect(canvas.getByText('7 contas cadastradas')).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Ver suspensas' }));
        await expect(canvas.getByText('Nenhuma conta suspensa')).toBeVisible();
    },
};
