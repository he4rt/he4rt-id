import { Form } from '@inertiajs/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { MoneyInput } from '@/components/forms/money-input';

const meta = {
    title: 'Formulários/MoneyInput',
    component: MoneyInput,
    args: {
        label: 'Valor do pagamento',
        name: 'amount',
        hint: 'Use vírgula para separar os centavos.',
    },
    argTypes: {
        error: { control: 'text' },
        defaultValue: { control: 'number' },
    },
    decorators: [
        (Story) => (
            <div className="w-full max-w-md">
                <Story />
            </div>
        ),
    ],
    parameters: {
        docs: {
            description: {
                component:
                    'O valor é informado em reais. Ao sair do campo, 1234,56 aparece como R$ 1.234,56. O formulário envia 1234.56, sem símbolo ou separador de milhar. As setas ajustam um centavo por vez.',
            },
        },
    },
} satisfies Meta<typeof MoneyInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Amount: Story = {
    name: 'Em reais',
    args: { defaultValue: 1234.56 },
};

export const Keyboard: Story = {
    name: 'Digitação e envio decimal',
    render: (args) => (
        <Form aria-label="Pagamento" onBefore={() => false}>
            <MoneyInput {...args} />
        </Form>
    ),
    play: async ({ canvas, userEvent }) => {
        const input = canvas.getByLabelText('Valor do pagamento', { selector: 'input' });
        const form = canvas.getByRole<HTMLFormElement>('form', { name: 'Pagamento' });
        await userEvent.type(input, '1234,55');
        await userEvent.keyboard('{ArrowUp}');
        await userEvent.tab();
        await expect(input).toHaveDisplayValue(/R\$\s1\.234,56/);
        await expect(new FormData(form).get('amount')).toBe('1234.56');
    },
};

export const Values: Story = {
    name: 'Saldo negativo, zero e limite excedido',
    render: () => (
        <>
            <MoneyInput name="balance" label="Saldo atual" defaultValue={-327.59} isReadOnly />
            <MoneyInput name="fee" label="Tarifa" defaultValue={0} />
            <MoneyInput
                name="transfer"
                label="Transferência"
                defaultValue={3250}
                error="O limite disponível é de R$ 3.000,00."
            />
        </>
    ),
};
