import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bookmark } from 'lucide-react';
import { useState } from 'react';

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
            <Typography type="h1">Guia da equipe</Typography>
            <Typography type="h2">Configuração da conta</Typography>
            <Typography type="h3">Preferências</Typography>
            <Typography type="h4">Avisos por e-mail</Typography>
            <Typography>
                Escolha as atualizações que deseja receber. É possível mudar a frequência a qualquer momento.
            </Typography>
            <Typography color="muted" type="body-sm">
                Última edição em 12 de maio
            </Typography>
            <Typography type="code">cargo laravel route:list</Typography>
        </article>
    ),
};
export const Keys: Story = {
    name: 'Kbd · Atalhos',
    render: () => (
        <dl className="grid max-w-xs grid-cols-[1fr_auto] items-center gap-3 text-sm">
            <dt>Buscar</dt>
            <dd>
                <Kbd>
                    <Kbd.Abbr keyValue="command" />
                    <Kbd.Content>K</Kbd.Content>
                </Kbd>
            </dd>
            <dt>Salvar</dt>
            <dd>
                <Kbd>
                    <Kbd.Abbr keyValue="ctrl" />
                    <Kbd.Content>S</Kbd.Content>
                </Kbd>
            </dd>
            <dt>Fechar</dt>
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
                <Card.Content>Conheça os perfis de acesso e escolha quem pode publicar em nome da equipe.</Card.Content>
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
                    <h3 className="font-semibold">Equipe</h3>
                    <Separator />
                    <div className="flex h-5 items-center gap-3 text-sm">
                        4 pessoas
                        <Separator orientation="vertical" />2 projetos
                    </div>
                    <code className="text-xs text-muted">{variant}</code>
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
            <ol className="divide-y divide-border text-sm">
                {activity.map((text) => (
                    <li className="py-4" key={text}>
                        {text}
                    </li>
                ))}
            </ol>
        </ScrollShadow>
    ),
};
