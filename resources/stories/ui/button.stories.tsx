import type { Meta, StoryObj } from '@storybook/react-vite';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Typography } from '@/components/ui/typography';

const variants = ['primary', 'secondary', 'tertiary', 'outline', 'ghost', 'danger', 'danger-soft'] as const;
interface Args {
    label: string;
    variant: (typeof variants)[number];
    size: 'sm' | 'md' | 'lg';
    isDisabled: boolean;
}
const meta = {
    title: 'Primitivos/Button',
    args: { label: 'Adicionar', size: 'md', variant: 'primary', isDisabled: false },
    argTypes: {
        variant: { options: variants, control: 'select' },
        size: { options: ['sm', 'md', 'lg'], control: 'inline-radio' },
    },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
    render: ({ label, ...props }) => <Button {...props}>{label}</Button>,
};
export const Variants: Story = {
    name: 'Button · Variantes e tamanhos',
    render: ({ label, isDisabled }) => (
        <div className="flex flex-col items-start gap-5">
            {variants.map((variant) => (
                <div className="flex flex-wrap items-center gap-3" key={variant}>
                    <Typography.Code color="muted" className="w-full md:w-28">
                        {variant}
                    </Typography.Code>
                    {(['sm', 'md', 'lg'] as const).map((size) => (
                        <Button key={size} size={size} variant={variant} isDisabled={isDisabled}>
                            {label}
                        </Button>
                    ))}
                </div>
            ))}
        </div>
    ),
};
export const States: Story = {
    name: 'Button · Estados',
    render: ({ label, ...props }) => (
        <div className="flex flex-wrap items-center gap-3">
            <Button {...props}>
                <Plus /> {label}
            </Button>
            <Button {...props} isPending>
                <Spinner color="current" size="sm" />
                {label}
            </Button>
            <Button {...props} isDisabled>
                <Plus /> {label}
            </Button>
            <Button {...props} isIconOnly aria-label={label}>
                <Plus />
            </Button>
        </div>
    ),
};
