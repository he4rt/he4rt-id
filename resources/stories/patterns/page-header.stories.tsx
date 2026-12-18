import type { Meta, StoryObj } from '@storybook/react-vite';
import { HelpCircle } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/layouts/page-header';
import { ToggleButton } from '@/components/ui/toggle-button';

const meta = {
    title: 'Padrões/PageHeader',
    component: PageHeader,
    args: { title: 'Administração', eyebrow: 'Minha organização' },
    argTypes: { actions: { control: false } },
} satisfies Meta<typeof PageHeader>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Simple: Story = { name: 'Cabeçalho de página' };

export const Context: Story = {
    name: 'Ajuda contextual',
    args: {
        title: 'Permissões',
        description: 'As permissões definem quais ações cada pessoa pode executar no painel.',
    },
    render: function ContextualHelp(props) {
        const [visible, setVisible] = useState(true);
        return (
            <PageHeader
                {...props}
                description={visible ? props.description : undefined}
                actions={
                    <ToggleButton isSelected={visible} onChange={setVisible}>
                        <HelpCircle aria-hidden="true" className="size-4" />
                        Ajuda
                    </ToggleButton>
                }
            />
        );
    },
};

export const LongTitle: Story = {
    name: 'Conteúdo extenso',
    args: {
        title: 'Histórico das alterações de permissões de acesso feitas pela equipe de administração',
        eyebrow: 'Instituto Brasileiro de Pesquisa e Desenvolvimento de Software e Tecnologias Educacionais',
    },
};
