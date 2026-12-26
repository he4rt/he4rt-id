import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { ErrorPage } from '@/components/error-page';

const meta = {
    title: 'Padrões/ErrorPage',
    component: ErrorPage,
    parameters: { layout: 'fullscreen' },
    args: { error: { status: 404, message: 'Not Found' } },
} satisfies Meta<typeof ErrorPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Missing: Story = {
    name: 'Página inexistente',
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
        await expect(canvas.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');
        await expect(canvas.queryByRole('button')).toBeNull();
    },
};

export const Failure: Story = {
    name: 'Falha do servidor',
    args: { error: { status: 500, message: 'Server Error' } },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('button', { name: 'Tentar novamente' })).toBeVisible();
    },
};

export const MissingArticle: Story = {
    name: 'Artigo inexistente',
    args: { home: { href: '/docs', label: 'Abrir documentação' } },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('link', { name: 'Abrir documentação' })).toHaveAttribute('href', '/docs');
    },
};
