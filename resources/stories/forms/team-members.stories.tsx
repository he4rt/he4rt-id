import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { TeamMembers } from '@/components/forms/team-members';

const meta = {
    title: 'Formulários/TeamMembers',
    component: TeamMembers,
    args: {
        teamName: 'Estúdio Aurora',
        members: [
            { id: 1, name: 'Ana Maria', email: 'ana@example.org', owner: true },
            { id: 2, name: 'Paulo Vieira', email: 'paulo@example.org', owner: false },
        ],
    },
} satisfies Meta<typeof TeamMembers>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Directory: Story = {
    name: 'Diretório para membros',
    play: async ({ canvas }) => {
        await expect(canvas.getByText('Paulo Vieira')).toBeVisible();
        await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
    },
};
export const Management: Story = {
    name: 'Gestão com confirmação de destino',
    args: { actions: { members: '/exemplo/membros', ownership: '/exemplo/propriedade' } },
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Remover paulo@example.org' });
        await userEvent.click(trigger);
        const dialog = await screen.findByRole('alertdialog');
        await expect(dialog).toHaveTextContent('paulo@example.org');
        await expect(dialog).toHaveTextContent('Estúdio Aurora');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
    },
};
