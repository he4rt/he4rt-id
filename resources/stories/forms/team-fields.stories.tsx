import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { TeamFields } from '@/components/forms/team-fields';

const meta = {
    title: 'Formulários/TeamFields',
    component: TeamFields,
    args: { errors: {} },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-md">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof TeamFields>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Create: Story = {
    name: 'Identidade e prévia do avatar',
    play: async ({ canvas, userEvent }) => {
        const name = canvas.getByRole('textbox', { name: /Nome da equipe/ });
        const slug = canvas.getByRole('textbox', { name: /Identificador/ });
        await userEvent.type(name, 'Estúdio Aurora');
        await expect(slug).toHaveValue('estudio-aurora');
        await userEvent.clear(slug);
        await userEvent.type(slug, 'aurora');
        await userEvent.type(name, ' LTDA');
        await expect(slug).toHaveValue('aurora');
        const violet = canvas.getByRole('radio', { name: 'Violeta' });
        await userEvent.click(violet);
        await expect(violet).toBeChecked();
        await expect(canvas.getByText('EA')).toBeVisible();
    },
};
export const Invalid: Story = {
    name: 'Identificador em uso',
    args: {
        team: { name: 'Aurora', slug: 'aurora', color: 'rose' },
        errors: { slug: 'Este identificador já está em uso.' },
    },
};
export const Pending: Story = {
    name: 'Salvando equipe',
    args: { team: { name: 'Estúdio Aurora', slug: 'aurora', color: 'green' }, disabled: true },
};
