import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Kbd } from '@/components/ui/kbd';
import { ScrollShadow } from '@/components/ui/scroll-shadow';
import { Separator } from '@/components/ui/separator';
import { Surface } from '@/components/ui/surface';
import { Typography } from '@/components/ui/typography';

const meta = { title: 'Primitivos/Layout e tipografia' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Hierarchy: Story = {
    name: 'Typography · Hierarquia',
    render: () => (
        <article className="grid max-w-xl gap-4">
            <Typography.Heading level={1}>Guia da equipe</Typography.Heading>
            <Typography.Heading level={2}>Configuração da conta</Typography.Heading>
            <Typography.Heading level={3}>Preferências</Typography.Heading>
            <Typography.Heading level={4}>Avisos por e-mail</Typography.Heading>
            <Typography.Paragraph>
                Escolha as atualizações que deseja receber. É possível mudar a frequência a qualquer momento.
            </Typography.Paragraph>
            <Typography.Paragraph color="muted" size="sm">
                Última edição em 12 de maio
            </Typography.Paragraph>
            <Typography.Code>cargo laravel route:list</Typography.Code>
        </article>
    ),
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('heading', { level: 1, name: 'Guia da equipe' })).toBeVisible();
        await expect(canvas.getByRole('heading', { level: 2, name: 'Configuração da conta' })).toBeVisible();
        await expect(canvas.getByRole('heading', { level: 3, name: 'Preferências' })).toBeVisible();
        await expect(canvas.getByRole('heading', { level: 4, name: 'Avisos por e-mail' })).toBeVisible();
        await expect(canvas.getByRole('code')).toHaveTextContent('cargo laravel route:list');
    },
};
export const Keys: Story = {
    name: 'Kbd · Atalhos',
    render: () => (
        <dl className="grid max-w-xs grid-cols-[1fr_auto] items-center gap-3">
            <dt>
                <Typography.Paragraph size="sm">Buscar</Typography.Paragraph>
            </dt>
            <dd>
                <Kbd>
                    <Kbd.Abbr keyValue="command" />
                    <Kbd.Content>K</Kbd.Content>
                </Kbd>
            </dd>
            <dt>
                <Typography.Paragraph size="sm">Salvar</Typography.Paragraph>
            </dt>
            <dd>
                <Kbd>
                    <Kbd.Abbr keyValue="ctrl" />
                    <Kbd.Content>S</Kbd.Content>
                </Kbd>
            </dd>
            <dt>
                <Typography.Paragraph size="sm">Fechar</Typography.Paragraph>
            </dt>
            <dd>
                <Kbd>
                    <Kbd.Content>Esc</Kbd.Content>
                </Kbd>
            </dd>
        </dl>
    ),
};
export const Article: Story = {
    name: 'Card · Favorito',
    render: function ArticleCard() {
        const [saved, setSaved] = useState(false);
        return (
            <Card className="max-w-sm">
                <Card.Header>
                    <Chip color="accent" size="sm">
                        Novidades
                    </Chip>
                    <Card.Title>Convites para a equipe</Card.Title>
                    <Card.Description>Leitura de 3 minutos</Card.Description>
                </Card.Header>
                <Card.Content>
                    <Typography.Paragraph>
                        Conheça os perfis de acesso e escolha quem pode publicar em nome da equipe.
                    </Typography.Paragraph>
                </Card.Content>
                <Card.Footer>
                    <Button variant="secondary" aria-pressed={saved} onPress={() => setSaved(!saved)}>
                        <Bookmark fill={saved ? 'currentColor' : 'none'} />
                        Salvar para depois
                    </Button>
                </Card.Footer>
            </Card>
        );
    },
};
export const Levels: Story = {
    name: 'Surface · Separator',
    render: () => (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(['default', 'secondary', 'tertiary'] as const).map((variant) => (
                <Surface key={variant} className="grid gap-3 rounded-lg p-5" variant={variant}>
                    <Typography.Heading level={3}>Equipe</Typography.Heading>
                    <Separator />
                    <div className="flex h-5 items-center gap-3">
                        <Typography.Paragraph size="sm">4 pessoas</Typography.Paragraph>
                        <Separator orientation="vertical" />
                        <Typography.Paragraph size="sm">2 projetos</Typography.Paragraph>
                    </div>
                    <Typography.Code color="muted" className="justify-self-start">
                        {variant}
                    </Typography.Code>
                </Surface>
            ))}
        </div>
    ),
};
const activity = [
    'Lia atualizou o perfil',
    'Ana entrou na equipe',
    'Rafael enviou um convite',
    'João criou um projeto',
    'Lia publicou uma nota',
    'Ana marcou a tarefa como concluída',
    'João exportou o relatório',
];
export const History: Story = {
    name: 'ScrollShadow · Histórico de atividades',
    render: () => (
        <ScrollShadow
            className="max-h-52 max-w-sm rounded-lg bg-surface px-4"
            tabIndex={0}
            role="region"
            aria-label="Histórico de atividades"
        >
            <ol className="divide-y divide-border">
                {activity.map((text) => (
                    <li className="py-4" key={text}>
                        <Typography.Paragraph size="sm">{text}</Typography.Paragraph>
                    </li>
                ))}
            </ol>
        </ScrollShadow>
    ),
};
