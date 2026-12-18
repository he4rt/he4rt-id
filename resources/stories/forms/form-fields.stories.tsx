import { Form } from '@inertiajs/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ComponentRef, useRef } from 'react';
import { expect } from 'storybook/test';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';

const meta = {
    title: 'Formulários/FormFields',
    component: FormFields,
    args: { children: null },
    argTypes: { children: { control: false } },
    parameters: {
        docs: {
            description: {
                component:
                    'Ao receber erros do Inertia, o primeiro campo inválido ganha foco. Este exemplo simula a resposta localmente. Edite cada campo para limpar sua mensagem.',
            },
        },
    },
} satisfies Meta<typeof FormFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Validation: Story = {
    name: 'Foco e correção de erros',
    render: function ValidationDemo() {
        const form = useRef<ComponentRef<typeof Form>>(null);
        return (
            <Form
                ref={form}
                noValidate
                className="w-full max-w-md"
                onSubmitCapture={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    form.current?.setError({
                        email: 'Este e-mail já está em uso.',
                        username: 'Este nome de usuário já está em uso.',
                    });
                }}
            >
                <FormFields>
                    <TextInput name="email" label="E-mail" type="email" defaultValue="ana@exemplo.com" />
                    <TextInput name="username" label="Nome de usuário" defaultValue="ana" />
                </FormFields>
                <SubmitButton>Simular erros</SubmitButton>
            </Form>
        );
    },
    play: async ({ canvas, userEvent }) => {
        const email = canvas.getByRole('textbox', { name: 'E-mail' });
        const username = canvas.getByRole('textbox', { name: 'Nome de usuário' });
        await userEvent.click(canvas.getByRole('button', { name: 'Simular erros' }));
        await expect(email).toHaveFocus();
        await expect(email).toHaveValue('ana@exemplo.com');
        await expect(email).toBeInvalid();
        await expect(username).toBeInvalid();
        await userEvent.clear(email);
        await userEvent.type(email, 'ana.silva@exemplo.com');
        await expect(email).toBeValid();
        await expect(username).toBeInvalid();
        await userEvent.type(username, '.silva');
        await expect(username).toBeValid();
    },
};
