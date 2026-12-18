import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mail, UserRound } from 'lucide-react';
import { expect } from 'storybook/test';
import { TextInput } from '@/components/forms/text-input';

const meta = {
    title: 'Formulários/TextInput',
    component: TextInput,
    args: {
        label: 'E-mail',
        name: 'email',
        type: 'email',
        autoComplete: 'email',
        placeholder: 'voce@exemplo.com',
        hint: 'Usaremos este endereço para enviar seu recibo.',
        isRequired: true,
    },
    argTypes: {
        prefix: { control: false },
        suffix: { control: false },
        action: { control: false },
        error: { control: 'text' },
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
                    'Associe o campo ao formulário do Inertia pelo nome. O erro do servidor aparece no lugar da dica e desaparece ao editar o valor. Use error para informar uma mensagem local.',
            },
        },
    },
} satisfies Meta<typeof TextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Email: Story = {
    name: 'Com ícone e dica',
    args: { prefix: <Mail aria-hidden="true" className="size-4" /> },
    play: async ({ canvas, userEvent }) => {
        const email = canvas.getByRole('textbox', { name: /E-mail/ });
        await expect(email).toHaveAccessibleDescription('Usaremos este endereço para enviar seu recibo.');
        await userEvent.type(email, 'ana@exemplo.com');
        await expect(email).toHaveValue('ana@exemplo.com');
    },
};

export const Invalid: Story = {
    name: 'Erro de validação',
    args: { defaultValue: 'ana@', error: 'Informe um endereço de e-mail completo.' },
    play: async ({ canvas }) => {
        const email = canvas.getByRole('textbox', { name: /E-mail/ });
        await expect(email).toBeInvalid();
        await expect(email).toHaveAccessibleDescription('Informe um endereço de e-mail completo.');
    },
};

export const States: Story = {
    name: 'Somente leitura e desabilitado',
    render: () => (
        <>
            <TextInput
                name="name"
                isReadOnly
                label="Nome completo"
                defaultValue="Ana Clara de Carvalho Monteiro da Silva"
                hint="Este é o nome cadastrado na conta."
                prefix={<UserRound aria-hidden="true" className="size-4" />}
            />
            <TextInput
                name="email"
                isDisabled
                label="E-mail secundário"
                placeholder="voce@exemplo.com"
                hint="Confirme seu e-mail principal para habilitar este campo."
            />
        </>
    ),
};
