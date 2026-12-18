import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

import { Accordion } from '@/components/ui/accordion';
import { Breadcrumbs } from '@/components/ui/breadcrumbs';
import { Button } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { DisclosureGroup } from '@/components/ui/disclosure-group';
import { Link } from '@/components/ui/link';
import { Pagination } from '@/components/ui/pagination';
import { Tabs } from '@/components/ui/tabs';
import { Typography } from '@/components/ui/typography';

const meta = { title: 'Primitivos/Navegação' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const faq = [
    { title: 'Como convido alguém?', detail: 'Abra a equipe, escolha Convidar e informe o e-mail da pessoa.' },
    {
        title: 'Quanto tempo vale o convite?',
        detail: 'O convite expira em sete dias. Você pode reenviá-lo na lista de pessoas.',
    },
    { title: 'Como altero um perfil?', detail: 'Selecione a pessoa e escolha o novo perfil em Permissões.' },
];
export const Questions: Story = {
    name: 'Accordion · Perguntas frequentes',
    render: () => (
        <Accordion className="w-full max-w-lg" defaultExpandedKeys={[faq[0].title]}>
            {faq.map(({ title, detail }) => (
                <Accordion.Item id={title} key={title}>
                    <Accordion.Heading>
                        <Accordion.Trigger>
                            {title}
                            <Accordion.Indicator>
                                <ChevronDown />
                            </Accordion.Indicator>
                        </Accordion.Trigger>
                    </Accordion.Heading>
                    <Accordion.Panel>
                        <Accordion.Body>
                            <Typography.Paragraph size="sm">{detail}</Typography.Paragraph>
                        </Accordion.Body>
                    </Accordion.Panel>
                </Accordion.Item>
            ))}
        </Accordion>
    ),
};
export const Expand: Story = {
    name: 'DisclosureGroup · Disclosure',
    render: () => (
        <DisclosureGroup allowsMultipleExpanded className="grid max-w-md gap-3">
            {faq.map(({ title, detail }) => (
                <Disclosure id={title} key={title}>
                    <Disclosure.Heading>
                        <Button slot="trigger" variant="secondary">
                            {title}
                            <Disclosure.Indicator />
                        </Button>
                    </Disclosure.Heading>
                    <Disclosure.Content>
                        <Disclosure.Body className="p-3">
                            <Typography.Paragraph size="sm">{detail}</Typography.Paragraph>
                        </Disclosure.Body>
                    </Disclosure.Content>
                </Disclosure>
            ))}
        </DisclosureGroup>
    ),
};
const sections = ['Conta', 'Segurança', 'Sessões'];
export const Trail: Story = {
    name: 'Breadcrumbs · Caminho atual',
    render: function AccountPath() {
        const [level, setLevel] = useState(2);
        return (
            <div className="grid gap-4 justify-items-start">
                <Breadcrumbs>
                    {sections.slice(0, level + 1).map((label, i) => (
                        <Breadcrumbs.Item key={label} onPress={() => setLevel(i)}>
                            {label}
                        </Breadcrumbs.Item>
                    ))}
                </Breadcrumbs>
                <Button variant="outline" size="sm" isDisabled={level === 2} onPress={() => setLevel(level + 1)}>
                    Avançar
                </Button>
            </div>
        );
    },
};
export const Pages: Story = {
    name: 'Pagination · Páginas',
    render: function PageSelector() {
        const [page, setPage] = useState(1);
        return (
            <div className="grid justify-items-start gap-3">
                <Pagination>
                    <Pagination.Content>
                        <Pagination.Item>
                            <Pagination.Previous
                                aria-label="Anterior"
                                isDisabled={page === 1}
                                onPress={() => setPage(page - 1)}
                            >
                                <Pagination.PreviousIcon />
                            </Pagination.Previous>
                        </Pagination.Item>
                        {[1, 2, 3].map((n) => (
                            <Pagination.Item key={n}>
                                <Pagination.Link isActive={n === page} onPress={() => setPage(n)}>
                                    {n}
                                </Pagination.Link>
                            </Pagination.Item>
                        ))}
                        <Pagination.Item>
                            <Pagination.Next
                                aria-label="Próxima"
                                isDisabled={page === 3}
                                onPress={() => setPage(page + 1)}
                            >
                                <Pagination.NextIcon />
                            </Pagination.Next>
                        </Pagination.Item>
                    </Pagination.Content>
                </Pagination>
                <Typography.Paragraph size="sm" color="muted">
                    <output>
                        Mostrando pessoas {page * 10 - 9} a {page * 10} de 30
                    </output>
                </Typography.Paragraph>
            </div>
        );
    },
};
export const Account: Story = {
    name: 'Tabs · Conta',
    render: () => (
        <Tabs className="max-w-md">
            <Tabs.ListContainer>
                <Tabs.List aria-label="Configurações da conta">
                    {sections.map((label) => (
                        <Tabs.Tab id={label} key={label}>
                            {label}
                            <Tabs.Indicator />
                        </Tabs.Tab>
                    ))}
                </Tabs.List>
            </Tabs.ListContainer>
            <Tabs.Panel id="Conta" className="pt-4">
                <Typography.Paragraph>Lia Martins · Editora</Typography.Paragraph>
            </Tabs.Panel>
            <Tabs.Panel id="Segurança" className="pt-4">
                <Typography.Paragraph>Verificação em duas etapas ativa</Typography.Paragraph>
            </Tabs.Panel>
            <Tabs.Panel id="Sessões" className="pt-4">
                <Typography.Paragraph>Dois dispositivos conectados</Typography.Paragraph>
            </Tabs.Panel>
        </Tabs>
    ),
};
export const External: Story = {
    name: 'Link · Documentação externa',
    render: () => (
        <Link href="https://heroui.com/docs/react" target="_blank" rel="noopener noreferrer">
            Documentação do HeroUI
            <Link.Icon aria-hidden="true" />
        </Link>
    ),
};
