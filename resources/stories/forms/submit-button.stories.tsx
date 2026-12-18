import { Form } from '@inertiajs/react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, LogOut } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { SubmitButton } from '@/components/forms/submit-button';
import { Button } from '@/components/ui/button';

const meta = {
    title: 'Formulários/SubmitButton',
    component: SubmitButton,
    args: { children: 'Salvar alterações', pendingLabel: 'Salvando', processing: false },
    argTypes: {
        icon: { control: false },
        iconPosition: { control: 'radio', options: ['start', 'end'] },
    },
    parameters: {
        docs: {
            description: {
                component:
                    'Dentro de Form, o botão acompanha o envio do Inertia. Fora dele, controle o estado com processing. O texto permanece visível e o indicador ocupa o espaço do ícone.',
            },
        },
    },
} satisfies Meta<typeof SubmitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Save: Story = { name: 'Salvar' };

export const Pending: Story = {
    name: 'Envio em andamento',
    args: { processing: true },
    play: async ({ canvas }) => {
        const button = canvas.getByRole('button', { name: /Salvar alterações/ });
        await expect(button).toBeDisabled();
        await expect(button).toHaveAccessibleName(/Salvando/);
    },
};

export const WithIcons: Story = {
    name: 'Ícones e tamanhos',
    render: ({ processing }) => (
        <div className="flex max-w-sm flex-col items-start gap-4">
            <SubmitButton
                processing={processing}
                icon={<ArrowRight aria-hidden="true" className="size-4" />}
                size="lg"
                fullWidth
            >
                Continuar
            </SubmitButton>
            <SubmitButton
                processing={processing}
                icon={<LogOut aria-hidden="true" className="size-4" />}
                iconPosition="start"
                variant="ghost"
                pendingLabel="Saindo"
            >
                Sair
            </SubmitButton>
        </div>
    ),
};

export const Submission: Story = {
    name: 'Simular envio',
    render: function SubmissionDemo() {
        const [pending, setPending] = useState(false);
        return (
            <Form
                className="flex flex-wrap items-center gap-3"
                onSubmitCapture={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    setPending(true);
                }}
            >
                <SubmitButton processing={pending}>Enviar convite</SubmitButton>
                <Button type="button" variant="secondary" isDisabled={!pending} onPress={() => setPending(false)}>
                    Concluir simulação
                </Button>
            </Form>
        );
    },
    play: async ({ canvas, userEvent }) => {
        const submit = canvas.getByRole('button', { name: 'Enviar convite' });
        await submit.ownerDocument.fonts.ready;
        const width = submit.offsetWidth;
        await userEvent.click(submit);
        await expect(submit).toBeDisabled();
        await expect(submit.offsetWidth).toBe(width);
        await userEvent.click(canvas.getByRole('button', { name: 'Concluir simulação' }));
        await expect(submit).toBeEnabled();
    },
};
