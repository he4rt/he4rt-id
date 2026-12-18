import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bold, Italic, Underline, RotateCcw, Star, Plus, Minus } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';
import type { Key } from '@/components/ui/list-box';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { CloseButton } from '@/components/ui/close-button';
import { ToggleButton } from '@/components/ui/toggle-button';
import { ToggleButtonGroup } from '@/components/ui/toggle-button-group';
import { Toolbar } from '@/components/ui/toolbar';
import { Separator } from '@/components/ui/separator';
import { Surface } from '@/components/ui/surface';
import { Typography } from '@/components/ui/typography';

const meta = { title: 'Primitivos/Ações' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Zoom: Story = {
    name: 'ButtonGroup · Zoom',
    render: function ZoomControls() {
        const [zoom, setZoom] = useState(100);
        return (
            <ButtonGroup variant="secondary" aria-label="Zoom">
                <Button isIconOnly aria-label="Diminuir" isDisabled={zoom <= 50} onPress={() => setZoom(zoom - 10)}>
                    <Minus />
                </Button>
                <Button className="w-24 tabular-nums" aria-label="Restaurar zoom" onPress={() => setZoom(100)}>
                    <ButtonGroup.Separator />
                    {zoom}%
                </Button>
                <Button isIconOnly aria-label="Aumentar" isDisabled={zoom >= 200} onPress={() => setZoom(zoom + 10)}>
                    <ButtonGroup.Separator />
                    <Plus />
                </Button>
            </ButtonGroup>
        );
    },
};
export const Dismiss: Story = {
    name: 'CloseButton · Dica',
    render: function DismissTip() {
        const [visible, setVisible] = useState(true);
        return (
            <div className="min-h-20">
                {visible ? (
                    <Surface className="flex max-w-sm items-center justify-between gap-3 rounded-lg p-4">
                        <Typography.Paragraph size="sm">Use as setas para navegar entre as abas.</Typography.Paragraph>
                        <CloseButton aria-label="Dispensar dica" onPress={() => setVisible(false)} />
                    </Surface>
                ) : (
                    <Button variant="outline" onPress={() => setVisible(true)}>
                        Mostrar dica
                    </Button>
                )}
            </div>
        );
    },
};
export const Favorite: Story = {
    name: 'ToggleButton · Favorito',
    render: function FavoriteToggle() {
        const [selected, setSelected] = useState(false);
        return (
            <ToggleButton isSelected={selected} onChange={setSelected}>
                <Star fill={selected ? 'currentColor' : 'none'} />
                Favorito
            </ToggleButton>
        );
    },
    play: async ({ canvas, userEvent }) => {
        const toggle = canvas.getByRole('button', { name: 'Favorito' });
        await userEvent.click(toggle);
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await userEvent.click(toggle);
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    },
};
export const Formatting: Story = {
    name: 'Toolbar · ToggleButtonGroup',
    render: function Editor() {
        const [styles, setStyles] = useState(new Set<Key>(['bold']));
        return (
            <Surface className="grid max-w-md gap-4 rounded-lg p-5">
                <Toolbar aria-label="Formatação">
                    <ToggleButtonGroup
                        aria-label="Estilo"
                        selectionMode="multiple"
                        selectedKeys={styles}
                        onSelectionChange={setStyles}
                    >
                        <ToggleButton id="bold" isIconOnly aria-label="Negrito">
                            <Bold />
                        </ToggleButton>
                        <ToggleButton id="italic" isIconOnly aria-label="Itálico">
                            <ToggleButtonGroup.Separator />
                            <Italic />
                        </ToggleButton>
                        <ToggleButton id="underline" isIconOnly aria-label="Sublinhado">
                            <ToggleButtonGroup.Separator />
                            <Underline />
                        </ToggleButton>
                    </ToggleButtonGroup>
                    <Separator orientation="vertical" />
                    <Button
                        variant="ghost"
                        isIconOnly
                        aria-label="Limpar formatação"
                        onPress={() => setStyles(new Set())}
                    >
                        <RotateCcw />
                    </Button>
                </Toolbar>
                <Typography.Paragraph
                    weight={styles.has('bold') ? 'bold' : 'normal'}
                    className={[styles.has('italic') && 'italic', styles.has('underline') && 'underline']
                        .filter(Boolean)
                        .join(' ')}
                >
                    Relatório de atividades
                </Typography.Paragraph>
            </Surface>
        );
    },
};
