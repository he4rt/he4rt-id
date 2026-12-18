import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn } from 'storybook/test';

import { ResultsPagination } from '@/components/navigation/results-pagination';

const meta = {
    title: 'Padrões/ResultsPagination',
    component: ResultsPagination,
    args: { page: 1, total: 23, pageSize: 10, onPageChange: fn() },
    argTypes: {
        page: { control: false },
        pageSize: { control: { type: 'number', min: 1 } },
        total: { control: { type: 'number', min: 0 } },
    },
    render: function Pages(props) {
        const [page, setPage] = useState(1);
        return (
            <ResultsPagination
                {...props}
                page={Math.min(page, Math.ceil(props.total / props.pageSize) || 1)}
                onPageChange={(next) => {
                    setPage(next);
                    props.onPageChange(next);
                }}
            />
        );
    },
} satisfies Meta<typeof ResultsPagination>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Pages: Story = {
    name: 'Navegar por resultados',
    play: async ({ canvas, userEvent }) => {
        const previous = canvas.getByRole('button', { name: 'Página anterior' });
        const next = canvas.getByRole('button', { name: 'Próxima página' });
        await expect(previous).toBeDisabled();
        await userEvent.click(next);
        await userEvent.click(next);
        await expect(next).toBeDisabled();
        await expect(canvas.getByText('21–23 de 23')).toBeVisible();
        await userEvent.click(previous);
        await userEvent.click(previous);
        await expect(previous).toBeDisabled();
    },
};
export const Empty: Story = { name: 'Lista vazia', args: { total: 0 } };
