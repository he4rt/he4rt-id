import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import { expect, fn, screen, waitFor, within } from 'storybook/test';

import { ConfirmDialog } from '@/components/overlays/confirm-dialog';
import { Button } from '@/components/ui/button';

const meta = {
    title: 'Padrões/ConfirmDialog',
    component: ConfirmDialog,
    args: {
        trigger: <Button variant="danger-soft">Revogar acesso</Button>,
        title: 'Revogar acesso de André Vieira?',
        description: 'André perderá acesso ao painel e precisará de um novo convite para voltar à equipe.',
        destructive: true,
        confirmLabel: 'Revogar acesso',
        onConfirm: fn(),
    },
    argTypes: { trigger: { control: false } },
    parameters: {
        docs: {
            description: {
                component:
                    'Use quando a pessoa precisar avaliar as consequências de uma ação. Retorne uma promessa em onConfirm para manter a janela aberta e bloquear novos envios até a conclusão. Se a promessa for rejeitada, a pessoa poderá tentar novamente.',
            },
        },
    },
} satisfies Meta<typeof ConfirmDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Destructive: Story = { name: 'Ação destrutiva' };

export const Confirm: Story = {
    name: 'Cancelar e confirmar pelo teclado',
    args: {
        trigger: <Button>Publicar</Button>,
        title: 'Publicar as alterações?',
        description: 'As novas permissões entram em vigor para toda a equipe assim que você publicar.',
        destructive: false,
        confirmLabel: 'Publicar alterações',
        onConfirm: fn(),
    },
    play: async ({ canvas, userEvent, args }) => {
        const trigger = canvas.getByRole('button', { name: 'Publicar' });
        await userEvent.click(trigger);
        const dialog = await screen.findByRole('alertdialog');
        await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
        await expect(args.onConfirm).not.toHaveBeenCalled();
        await userEvent.keyboard('{Enter}');
        const reopened = await screen.findByRole('alertdialog');
        await waitFor(() => expect(within(reopened).getByRole('button', { name: 'Cancelar' })).toHaveFocus());
        await userEvent.tab();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(trigger).toHaveFocus());
    },
};

export const Pending: Story = {
    name: 'Carregamento assíncrono',
    args: { onConfirm: fn(() => new Promise<void>((resolve) => setTimeout(resolve, 1500))) },
};

export const ErrorAndRetry: Story = {
    name: 'Erro e nova tentativa',
    args: { errorMessage: 'A conexão caiu. Tente revogar o acesso novamente.', onConfirm: fn() },
    render: function Retry(props) {
        const retry = useRef(false);
        return (
            <ConfirmDialog
                {...props}
                onConfirm={async () => {
                    if (!retry.current) {
                        retry.current = true;
                        throw new Error('Falha de conexão');
                    }
                    await props.onConfirm();
                }}
            />
        );
    },
    play: async ({ canvas, userEvent, args }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Revogar acesso' }));
        const dialog = within(await screen.findByRole('alertdialog'));
        const confirm = dialog.getByRole('button', { name: 'Revogar acesso' });
        await userEvent.click(confirm);
        await expect(await dialog.findByRole('alert')).toHaveTextContent('A conexão caiu');
        await userEvent.click(confirm);
        await waitFor(() => expect(args.onConfirm).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    },
};
