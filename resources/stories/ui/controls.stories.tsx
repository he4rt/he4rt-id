import type { Meta, StoryObj } from '@storybook/react-vite';

import { Checkbox } from '@/components/ui/checkbox';
import { CheckboxGroup } from '@/components/ui/checkbox-group';
import { Description } from '@/components/ui/description';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { RadioGroup } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { SwitchGroup } from '@/components/ui/switch-group';

interface Args {
    isDisabled: boolean;
    isReadOnly: boolean;
}
const meta = {
    title: 'Primitivos/Controles',
    args: { isDisabled: false, isReadOnly: false },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Permissions: Story = {
    name: 'CheckboxGroup · Checkbox',
    render: (props) => (
        <CheckboxGroup {...props} defaultValue={['Ler']}>
            <Label>Permissões da equipe</Label>
            <Description>Escolha uma ou mais ações.</Description>
            {['Ler', 'Editar', 'Publicar', 'Excluir'].map((label) => (
                <Checkbox key={label} value={label} isDisabled={label === 'Excluir'}>
                    <Checkbox.Content>
                        <Checkbox.Control>
                            <Checkbox.Indicator />
                        </Checkbox.Control>
                        {label}
                    </Checkbox.Content>
                </Checkbox>
            ))}
        </CheckboxGroup>
    ),
};
export const Frequency: Story = {
    name: 'RadioGroup · Radio',
    render: (props) => (
        <RadioGroup {...props} defaultValue="Semanal">
            <Label>Resumo de atividades</Label>
            {['Diário', 'Semanal', 'Mensal'].map((label) => (
                <Radio key={label} value={label}>
                    <Radio.Content>
                        <Radio.Control>
                            <Radio.Indicator />
                        </Radio.Control>
                        {label}
                    </Radio.Content>
                </Radio>
            ))}
        </RadioGroup>
    ),
};
export const Notifications: Story = {
    name: 'Switch · SwitchGroup',
    render: (props) => (
        <SwitchGroup role="group" aria-label="Notificações" orientation="vertical">
            <Switch {...props} defaultSelected>
                <Switch.Content>
                    <Switch.Control>
                        <Switch.Thumb />
                    </Switch.Control>
                    Menções diretas
                </Switch.Content>
            </Switch>
            <Switch {...props}>
                <Switch.Content>
                    <Switch.Control>
                        <Switch.Thumb />
                    </Switch.Control>
                    Comentários em publicações
                </Switch.Content>
            </Switch>
            <Switch defaultSelected isDisabled>
                <Switch.Content>
                    <Switch.Control>
                        <Switch.Thumb />
                    </Switch.Control>
                    Alertas de segurança
                </Switch.Content>
                <Description>Obrigatórios para administradores.</Description>
            </Switch>
        </SwitchGroup>
    ),
};
export const Rollout: Story = {
    parameters: { controls: { exclude: ['isReadOnly'] } },
    name: 'Slider · Liberação gradual',
    render: (props) => (
        <Slider
            isDisabled={props.isDisabled}
            className="w-full max-w-sm"
            defaultValue={0.4}
            step={0.05}
            maxValue={1}
            formatOptions={{ style: 'percent' }}
        >
            <Label>Contas com acesso antecipado</Label>
            <Slider.Output />
            <Slider.Track>
                <Slider.Fill />
                <Slider.Thumb />
            </Slider.Track>
        </Slider>
    ),
};
