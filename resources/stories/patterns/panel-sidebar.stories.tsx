import { ArrowLeft, Flag, LayoutDashboard } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { PageHeader } from '@/components/layouts/page-header';
import { PanelSidebar } from '@/components/navigation/panel-sidebar';

const meta = {
    title: 'Padrões/PanelSidebar',
    component: PanelSidebar,
    parameters: { fullPage: true },
    args: {
        name: 'Minha aplicação',
        label: 'Administração',
        current: '/admin/flags?target=12',
        items: [
            { label: 'Visão geral', icon: LayoutDashboard, href: '/admin', native: true },
            { label: 'Feature flags', icon: Flag, href: '/admin/flags', native: true },
        ],
        footer: { label: 'Voltar ao painel', icon: ArrowLeft, href: '/app', native: true },
    },
    argTypes: { items: { control: false }, footer: { control: false } },
    render: (args) => (
        <div
            className="min-h-dvh lg:flex"
            onClickCapture={(event) => {
                if (event.target instanceof Element && event.target.closest('a')) event.preventDefault();
            }}
        >
            <PanelSidebar {...args} />
            <main className="min-w-0 flex-1 p-6 lg:p-10">
                <PageHeader
                    title="Feature flags"
                    description="Reduza a largura da janela para abrir o menu lateral pelo cabeçalho. Os links ficam nesta prévia."
                />
            </main>
        </div>
    ),
} satisfies Meta<typeof PanelSidebar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Navigation: Story = {
    name: 'Navegação e foco',
    play: async ({ canvas, userEvent }) => {
        const open = canvas.queryByRole('button', { name: 'Abrir menu' });
        if (open) {
            await userEvent.click(open);
            await screen.findByRole('dialog', { name: 'Administração' });
            await expect(screen.getByRole('link', { name: 'Feature flags' })).toHaveAttribute('aria-current', 'page');
            await userEvent.keyboard('{Escape}');
            await waitFor(async () => {
                await expect(open).toHaveFocus();
            });
        } else {
            await userEvent.click(canvas.getByRole('button', { name: 'Recolher menu' }));
            await expect(canvas.getByRole('link', { name: 'Feature flags' })).toHaveAttribute('aria-current', 'page');
            await userEvent.click(canvas.getByRole('button', { name: 'Expandir menu' }));
        }
    },
};

export const LongTitle: Story = {
    name: 'Nome longo e seção ativa',
    args: { name: 'Cooperativa dos empreendedores e produtores independentes do Brasil' },
};

export const Grouped: Story = {
    name: 'Seções e fila de análise',
    args: {
        current: '/admin?review=pending',
        items: [
            { group: 'Gestão', label: 'Visão geral', icon: LayoutDashboard, href: '/admin', native: true },
            {
                group: 'Revisões',
                label: 'Em análise',
                icon: Flag,
                count: 4,
                href: '/admin?review=pending',
                native: true,
            },
        ],
    },
    play: async ({ canvas, userEvent }) => {
        const open = canvas.queryByRole('button', { name: 'Abrir menu' });
        if (open) await userEvent.click(open);
        const menu = open ? screen : canvas;
        const queue = await menu.findByRole('link', { name: 'Em análise 4' });
        await expect(queue).toHaveAttribute('aria-current', 'page');
        await expect(menu.getByRole('link', { name: 'Visão geral' })).not.toHaveAttribute('aria-current');
        if (open) {
            await userEvent.keyboard('{Escape}');
            await waitFor(async () => {
                await expect(open).toHaveFocus();
            });
        } else {
            await userEvent.click(canvas.getByRole('button', { name: 'Recolher menu' }));
            await expect(queue).toHaveAccessibleName('Em análise 4');
            await userEvent.click(canvas.getByRole('button', { name: 'Expandir menu' }));
        }
    },
};
