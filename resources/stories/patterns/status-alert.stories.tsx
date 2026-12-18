import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { StatusAlert } from '@/components/feedback/status-alert';

const meta = {
    title: 'Padrões/StatusAlert',
    component: StatusAlert,
    args: { status: 'success', children: 'As permissões de André foram atualizadas.' },
    argTypes: { status: { options: ['success', 'default', 'accent', 'warning', 'danger'], control: 'select' } },
} satisfies Meta<typeof StatusAlert>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
    name: 'Mensagem de sucesso',
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('status')).toHaveTextContent('As permissões de André foram atualizadas.');
    },
};

export const Danger: Story = {
    name: 'Erro com instruções',
    args: {
        title: 'Não foi possível salvar',
        status: 'danger',
        children: 'A conexão caiu.\nConfira sua rede e tente novamente.',
    },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('alert')).toHaveTextContent('Não foi possível salvar');
    },
};

export const Variants: Story = {
    name: 'Avisos e orientações',
    render: () => (
        <div className="grid max-w-xl gap-4">
            <StatusAlert status="default" title="Mudanças no painel">
                A partir de segunda-feira, o histórico ficará disponível na aba Atividade.
            </StatusAlert>
            <StatusAlert status="accent" title="Relatório disponível">
                Você já pode consultar os acessos desta semana.
            </StatusAlert>
            <StatusAlert status="warning" title="Convite perto de expirar">
                Reenvie o convite até amanhã para manter o link ativo.
            </StatusAlert>
        </div>
    ),
};
