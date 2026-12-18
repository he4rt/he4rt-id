import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Bell, Check, Layers, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';

import { PageHeader } from '@/components/layouts/page-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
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
                <Card.Title className="text-xl font-semibold tracking-tight">Notificações</Card.Title>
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
                <div className="ds-panel-padding flex flex-col justify-between gap-8 rounded-2xl bg-accent text-accent-foreground">
                    <div className="flex items-center gap-2 text-sm font-medium">
                        <Layers aria-hidden="true" className="size-5" />
                        Tipografia
                    </div>
                    <p className="text-7xl font-semibold tracking-tight">
                        Aa <span className="font-normal tabular-nums">01</span>
                    </p>
                    <div>
                        <p className="ds-page-title">Título da página</p>
                        <p className="mt-1">Texto de leitura e instruções do painel.</p>
                    </div>
                </div>
                <Preferences />
            </div>
            <section className="grid gap-4">
                <h2 className="text-xl font-semibold tracking-tight">Cores por função</h2>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
                    {palette.map(([name, token, color]) => (
                        <li key={token} className="min-w-0">
                            <div className={`mb-2 h-16 rounded-xl border border-foreground/10 ${color}`} />
                            <p className="text-sm font-medium">{name}</p>
                            <code className="text-xs text-muted">--{token}</code>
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
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-4">
                        <p className="font-medium">{density === 'comfortable' ? 'Aplicação' : 'Administração'}</p>
                        <ArrowRight aria-hidden="true" className="size-4 text-muted" />
                        <code className="text-sm text-muted">{density}</code>
                    </div>
                </section>
            ))}
        </div>
    ),
};
