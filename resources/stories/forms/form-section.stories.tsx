import { Form } from '@inertiajs/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mail, UserRound } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { FormSection } from '@/components/forms/form-section';
import { MoneyInput } from '@/components/forms/money-input';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { Typography } from '@/components/ui/typography';

const meta = {
    title: 'Formulários/FormSection',
    component: FormSection,
    args: {
        title: 'Dados pessoais',
        description: 'Atualize o nome e o e-mail usados na sua conta.',
        children: null,
    },
    argTypes: { children: { control: false } },
    decorators: [
        (Story) => (
            <div className="mx-auto w-full max-w-4xl">
                <Story />
            </div>
        ),
    ],
    parameters: {
        docs: {
            description: {
                component:
                    'Agrupe os campos de uma tarefa pelo título. Em telas largas a descrição fica à esquerda. Em telas menores, ela vem antes dos campos.',
            },
        },
    },
} satisfies Meta<typeof FormSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Profile: Story = {
    name: 'Dados pessoais',
    render: function ProfileDemo(args) {
        const [saved, setSaved] = useState(false);
        return (
            <FormSection {...args}>
                <Form
                    noValidate
                    onInput={() => setSaved(false)}
                    onSubmitCapture={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setSaved(true);
                    }}
                >
                    <TextInput
                        name="name"
                        label="Nome"
                        autoComplete="name"
                        defaultValue="Ana Carvalho"
                        prefix={<UserRound aria-hidden="true" className="size-4" />}
                    />
                    <TextInput
                        name="email"
                        label="E-mail"
                        autoComplete="email"
                        type="email"
                        defaultValue="ana@exemplo.com"
                        prefix={<Mail aria-hidden="true" className="size-4" />}
                    />
                    <SubmitButton className="w-full sm:w-auto">Salvar alterações</SubmitButton>
                    <Typography.Paragraph size="sm" color="muted" className="mt-2 min-h-5" role="status">
                        {saved && 'Alterações salvas na simulação.'}
                    </Typography.Paragraph>
                </Form>
            </FormSection>
        );
    },
    play: async ({ canvas, userEvent }) => {
        await expect(canvas.getByRole('region', { name: 'Dados pessoais' })).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Salvar alterações' }));
        await expect(canvas.getByRole('status')).toHaveTextContent('Alterações salvas na simulação.');
    },
};

export const Summary: Story = {
    name: 'Resumo somente leitura',
    args: {
        title: 'Detalhes da despesa',
        description: 'Confira os valores lançados neste mês.',
        children: (
            <>
                <TextInput name="description" label="Descrição" defaultValue="Hospedagem da aplicação" isReadOnly />
                <MoneyInput name="amount" label="Valor total" defaultValue={218.9} isReadOnly />
            </>
        ),
    },
};
