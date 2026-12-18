import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { ColorArea } from '@/components/ui/color-area';
import { ColorField } from '@/components/ui/color-field';
import { ColorPicker, parseColor, type Color } from '@/components/ui/color-picker';
import { ColorSlider } from '@/components/ui/color-slider';
import { ColorSwatch } from '@/components/ui/color-swatch';
import { ColorSwatchPicker } from '@/components/ui/color-swatch-picker';
import { Label } from '@/components/ui/label';

interface Args {
    color: string;
    palette: string[];
}
const palette = ['#3769DC', '#127C6E', '#923AB2', '#D3355A', '#CE6328'];
const meta = {
    title: 'Primitivos/Cores',
    args: { color: palette[0], palette },
    argTypes: { color: { control: 'color' }, palette: { control: false } },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

function ColorControls({ value, onChange }: { value?: Color; onChange?: (next: Color) => void }) {
    return (
        <>
            <ColorArea
                value={value}
                onChange={onChange}
                aria-label="Saturação e brilho"
                className="max-w-full"
                colorSpace="hsb"
                xChannel="saturation"
                yChannel="brightness"
            >
                <ColorArea.Thumb />
            </ColorArea>
            <ColorSlider value={value} onChange={onChange} channel="hue" colorSpace="hsb" className="gap-2">
                <Label>Matiz</Label>
                <ColorSlider.Output />
                <ColorSlider.Track>
                    <ColorSlider.Thumb />
                </ColorSlider.Track>
            </ColorSlider>
            <ColorField
                value={value}
                onChange={
                    onChange
                        ? (next) => {
                              if (next) onChange(next);
                          }
                        : undefined
                }
            >
                <Label>Hexadecimal</Label>
                <ColorField.Group>
                    <ColorField.Prefix>
                        <ColorSwatch color={value} size="xs" />
                    </ColorField.Prefix>
                    <ColorField.Input className="min-w-0 text-base" />
                </ColorField.Group>
            </ColorField>
        </>
    );
}
export const Picker: Story = {
    name: 'ColorPicker · ColorSwatch',
    render: ({ color }) => (
        <ColorPicker key={color} defaultValue={color}>
            <ColorPicker.Trigger>
                <ColorSwatch size="lg" />
                <Label>Cor do projeto</Label>
            </ColorPicker.Trigger>
            <ColorPicker.Popover className="max-h-[75dvh] overflow-y-auto">
                <ColorControls />
            </ColorPicker.Popover>
        </ColorPicker>
    ),
};
function InlineEditor({ color }: { color: string }) {
    const [value, setValue] = useState(() => parseColor(color));
    return (
        <div className="grid max-w-64 gap-4">
            <ColorControls value={value} onChange={setValue} />
        </div>
    );
}
export const Channels: Story = {
    name: 'ColorArea · ColorSlider e ColorField',
    render: ({ color }) => <InlineEditor key={color} color={color} />,
};
export const Samples: Story = {
    name: 'ColorSwatchPicker · Paleta',
    render: ({ color, palette }) => (
        <ColorSwatchPicker
            aria-label="Cor da etiqueta"
            key={color}
            defaultValue={color}
            className="flex flex-wrap gap-3"
        >
            {palette.map((choice) => (
                <ColorSwatchPicker.Item key={choice} color={choice}>
                    <ColorSwatchPicker.Swatch />
                    <ColorSwatchPicker.Indicator />
                </ColorSwatchPicker.Item>
            ))}
        </ColorSwatchPicker>
    ),
};
