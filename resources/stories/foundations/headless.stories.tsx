import type { Meta, StoryObj } from '@storybook/react-vite';
import { Check, LayoutGrid, Rows3 } from 'lucide-react';
import { expect } from 'storybook/test';

import { Label, Radio, RadioGroup } from '@/components/ui/headless';

const meta = { title: 'Fundamentos/Headless' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const ViewPicker: Story = {
    name: 'RadioGroup com aparência própria',
    render: () => (
        <RadioGroup defaultValue="list" className="flex max-w-lg flex-col gap-3">
            <Label className="text-sm font-semibold">Visualização dos resultados</Label>
            <div className="grid gap-3 sm:grid-cols-2">
                {[
                    { label: 'Lista', value: 'list', icon: Rows3 },
                    { label: 'Grade', value: 'grid', icon: LayoutGrid },
                ].map(({ label, value, icon: Icon }) => (
                    <Radio
                        value={value}
                        key={value}
                        className="ds-panel-padding flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-focus data-[selected]:border-accent data-[selected]:bg-accent-soft data-[selected]:text-accent-soft-foreground"
                    >
                        {({ isSelected }) => (
                            <>
                                <Icon aria-hidden="true" className="size-5" />
                                {label}
                                {isSelected && <Check aria-hidden="true" className="ms-auto size-4" />}
                            </>
                        )}
                    </Radio>
                ))}
            </div>
        </RadioGroup>
    ),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('radio', { name: 'Lista' }));
        await userEvent.keyboard('{ArrowRight}');
        await expect(canvas.getByRole('radio', { name: 'Grade' })).toBeChecked();
    },
};
