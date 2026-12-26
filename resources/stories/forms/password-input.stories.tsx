import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PasswordInput } from '@/components/forms/password-input';

const meta = {
    title: 'Formulários/PasswordInput',
    component: PasswordInput,
    args: {
        name: 'password',
        label: 'Senha',
        isRequired: true,
        placeholder: 'Digite sua senha',
    },
    argTypes: {
        autoComplete: { options: ['current-password', 'new-password'], control: 'radio' },
        action: { control: false },
        error: { control: 'text' },
        hint: { control: 'text' },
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
                    'Use current-password para autenticação e new-password para criar ou confirmar uma senha. A visibilidade é independente em cada campo.',
            },
        },
    },
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Visibility: Story = {
    name: 'Mostrar e ocultar pelo teclado',
    play: async ({ canvas, userEvent }) => {
        const password = canvas.getByLabelText(/^Senha/);
        await expect(password).toHaveAttribute('type', 'password');
        await userEvent.type(password, 'amostra123');
        await userEvent.tab();
        const toggle = canvas.getByRole('button', { name: 'Mostrar senha' });
        await expect(toggle).toHaveFocus();
        await expect(toggle.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
        await expect(toggle.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
        await expect(getComputedStyle(toggle).outlineStyle).toBe('solid');
        await userEvent.keyboard('{Enter}');
        await expect(password).toHaveAttribute('type', 'text');
        await expect(password).toHaveValue('amostra123');
        await userEvent.click(canvas.getByRole('button', { name: 'Ocultar senha' }));
        await expect(password).toHaveAttribute('type', 'password');
        await expect(password).toHaveValue('amostra123');
    },
};

export const Confirmation: Story = {
    name: 'Nova senha e confirmação',
    render: () => (
        <>
            <PasswordInput
                name="password"
                label="Nova senha"
                autoComplete="new-password"
                hint="Pelo menos 8 caracteres."
                placeholder="Crie uma senha"
            />
            <PasswordInput
                name="password_confirmation"
                label="Confirmar senha"
                autoComplete="new-password"
                error="As senhas não coincidem."
                placeholder="Repita a senha"
            />
        </>
    ),
};
