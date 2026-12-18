import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';

import { DataTable } from '@/components/data-display/data-table';
import { EmptyState } from '@/components/feedback/empty-state';
import { type Account, accounts, columns, searchText } from './accounts';

const meta = {
    title: 'Padrões/DataTable',
    component: DataTable<Account>,
    args: {
        title: 'Contas da equipe',
        pageSize: 4,
        searchLabel: 'Buscar nome ou e-mail',
        rows: accounts,
        columns,
        searchText,
    },
    argTypes: {
        pageSize: { control: { type: 'number', min: 1, step: 1 } },
        columns: { control: false },
        searchText: { control: false },
        emptyState: { control: false },
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Para listas já carregadas. A busca ignora acentos e maiúsculas. Use sortValue para ordenar por um valor diferente do conteúdo exibido na célula. A primeira coluna identifica a linha.',
            },
        },
    },
} satisfies Meta<typeof DataTable<Account>>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Team: Story = {
    name: 'Contas da equipe',
};

export const Interactions: Story = {
    name: 'Ordenação, páginas e busca',
    play: async ({ canvas, userEvent, step }) => {
        await step('Ordenar pela quantidade de acessos', async () => {
            const header = canvas.getByRole('columnheader', { name: /Acessos/ });
            await userEvent.click(header);
            await expect(header).toHaveAttribute('aria-sort', 'ascending');
            await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('Rita Azevedo');
            await userEvent.click(header);
            await expect(header).toHaveAttribute('aria-sort', 'descending');
            await expect(canvas.getAllByRole('rowheader')[0]).toHaveTextContent('Luísa Carvalho');
        });
        await step('Avançar até a última página', async () => {
            const next = canvas.getByRole('button', { name: 'Próxima página' });
            await userEvent.click(next);
            await expect(next).toBeDisabled();
            await expect(canvas.getByText('5–7 de 7')).toBeVisible();
        });
        const input = canvas.getByRole('searchbox', { name: 'Buscar nome ou e-mail' });
        await step('Buscar sem acento a partir da segunda página', async () => {
            await userEvent.type(input, 'luisa carvalho');
            await expect(canvas.getByText('Luísa Carvalho')).toBeVisible();
            await expect(canvas.getByText('1–1 de 1')).toBeVisible();
        });
        await step('Limpar a busca sem resultados e recuperar o foco', async () => {
            await userEvent.type(input, 'x');
            await expect(canvas.getByText('Nenhum resultado')).toBeVisible();
            await userEvent.click(canvas.getByRole('button', { name: 'Limpar busca' }));
            await expect(input).toHaveValue('');
            await expect(input).toHaveFocus();
            await expect(canvas.getByText('1–4 de 7')).toBeVisible();
        });
    },
};

export const Loading: Story = {
    name: 'Primeiro carregamento',
    args: { rows: undefined },
};

export const Empty: Story = {
    name: 'Equipe vazia',
    args: {
        rows: [],
        emptyState: (
            <EmptyState
                title="Nenhuma conta cadastrada"
                description="As contas aparecem aqui assim que as pessoas aceitam o convite."
            />
        ),
    },
};

export const LongText: Story = {
    name: 'Nome e e-mail extensos',
    args: {
        rows: [
            {
                ...accounts[0],
                name: 'Luísa Martins de Carvalho e Silva do Nascimento',
                email: 'luisa.martins.de.carvalho.silva.nascimento@example.com',
            },
            ...accounts.slice(1),
        ],
    },
};
