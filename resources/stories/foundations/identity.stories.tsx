import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Bell, Check, Layers, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { HeartMark } from '@/components/heart-mark';
import { PageHeader } from '@/components/layouts/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Surface } from '@/components/ui/surface';
import { Switch } from '@/components/ui/switch';
import { Typography } from '@/components/ui/typography';
import { StatusBadge } from '@/components/data-display/status-badge';

const meta = { title: 'Fundamentos/Identidade visual' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const palette = [
    ['Ação', 'accent', 'bg-accent'],
    ['Texto', 'foreground', 'bg-foreground'],
    ['Descrição', 'muted', 'bg-muted'],
    ['Superfície', 'surface', 'bg-surface'],
    ['Sucesso', 'success', 'bg-success'],
    ['Atenção', 'warning', 'bg-warning'],
    ['Perigo', 'danger', 'bg-danger'],
    ['Divisor', 'border', 'bg-border'],
];

function Preferences() {
    const [enabled, setEnabled] = useState(true);
    const [saved, setSaved] = useState(true);
    const changed = enabled !== saved;

    return (
        <Card className="ds-panel-padding gap-5 border border-border shadow-none">
            <Card.Header className="gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                        <Bell className="size-5" aria-hidden="true" />
                    </span>
                    <span role="status">
                        <StatusBadge status={changed ? 'warning' : 'success'}>
                            {changed ? 'Não salvo' : 'Salvo'}
                        </StatusBadge>
                    </span>
                </div>
                <Typography.Heading level={2}>Notificações</Typography.Heading>
            </Card.Header>
            <Card.Content>
                <Switch isSelected={enabled} onChange={setEnabled} className="w-full">
                    <Switch.Content className="w-full justify-between">
                        Resumo semanal por e-mail
                        <Switch.Control>
                            <Switch.Thumb />
                        </Switch.Control>
                    </Switch.Content>
                </Switch>
            </Card.Content>
            <Card.Footer className="flex flex-wrap justify-end gap-2 border-t border-separator pt-4">
                <Button variant="ghost" isDisabled={!changed} onPress={() => setEnabled(saved)}>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Desfazer
                </Button>
                <Button isDisabled={!changed} onPress={() => setSaved(enabled)}>
                    <Check className="size-4" aria-hidden="true" />
                    Salvar
                </Button>
            </Card.Footer>
        </Card>
    );
}

export const Overview: Story = {
    name: 'Visão geral',
    render: () => (
        <main className="grid gap-8">
            <PageHeader
                eyebrow="DESIGN.md"
                title="Identidade visual"
                description="Alterne o modo de cor e a densidade na barra do Storybook para comparar os dois painéis. As preferências abaixo valem apenas para esta prévia."
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Surface className="ds-panel-padding flex flex-col justify-between gap-8 rounded-2xl bg-accent text-accent-foreground">
                    <Typography.Paragraph
                        size="sm"
                        weight="medium"
                        className="flex items-center gap-2 text-accent-foreground"
                    >
                        <Layers aria-hidden="true" className="size-5" />
                        Tipografia
                    </Typography.Paragraph>
                    <Typography.Paragraph weight="semibold" className="text-7xl tracking-tight text-accent-foreground">
                        Aa <span className="font-normal tabular-nums">01</span>
                    </Typography.Paragraph>
                    <div>
                        <Typography.Heading level={2} className="text-accent-foreground">
                            Título da seção
                        </Typography.Heading>
                        <Typography.Paragraph className="mt-1 text-accent-foreground">
                            Texto de leitura e instruções do painel.
                        </Typography.Paragraph>
                    </div>
                </Surface>
                <Preferences />
            </div>
            <section className="grid gap-4">
                <Typography.Heading level={2}>Cores por função</Typography.Heading>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
                    {palette.map(([name, token, color]) => (
                        <li key={token} className="min-w-0">
                            <div className={`mb-2 h-16 rounded-xl border border-foreground/10 ${color}`} />
                            <Typography.Paragraph size="sm" weight="medium">
                                {name}
                            </Typography.Paragraph>
                            <Typography.Code color="muted">--{token}</Typography.Code>
                        </li>
                    ))}
                </ul>
            </section>
        </main>
    ),
};

export const Changes: Story = {
    name: 'Alterar uma preferência',
    render: () => (
        <div className="max-w-md">
            <Preferences />
        </div>
    ),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('switch'));
        await expect(canvas.getByRole('status')).toHaveTextContent('Não salvo');
        await userEvent.click(canvas.getByRole('button', { name: 'Salvar' }));
        await expect(canvas.getByRole('status')).toHaveTextContent('Salvo');
    },
};

export const Density: Story = {
    name: 'Espaçamento dos painéis',
    render: () => (
        <div className="grid gap-4 sm:grid-cols-2">
            {['comfortable', 'compact'].map((density) => (
                <section key={density} data-density={density} className="ds-panel-padding rounded-2xl bg-accent-soft">
                    <Surface className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-4">
                        <Typography.Paragraph weight="medium">
                            {density === 'comfortable' ? 'Aplicação' : 'Administração'}
                        </Typography.Paragraph>
                        <ArrowRight aria-hidden="true" className="size-4 text-muted" />
                        <Typography.Code color="muted">{density}</Typography.Code>
                    </Surface>
                </section>
            ))}
        </div>
    ),
};

export const Community: Story = {
    name: 'Símbolo da He4rt',
    render: () => (
        <div className="flex items-center gap-2 text-lg font-bold">
            <HeartMark className="h-6 w-7" />
            He4rt ID
        </div>
    ),
};
