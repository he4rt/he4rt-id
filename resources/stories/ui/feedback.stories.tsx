import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Avatar } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Meter } from '@/components/ui/meter';
import { ProgressBar } from '@/components/ui/progress-bar';
import { ProgressCircle } from '@/components/ui/progress-circle';
import { Skeleton } from '@/components/ui/skeleton';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { Surface } from '@/components/ui/surface';
import { Switch } from '@/components/ui/switch';
import { Typography } from '@/components/ui/typography';

const meta = { title: 'Primitivos/Feedback' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const notices = [
    {
        status: 'default',
        title: 'Novo resumo disponível',
        description: 'Confira as atividades da equipe nesta semana.',
    },
    { status: 'accent', title: 'Atualização disponível', description: 'Atualize a página para usar os novos filtros.' },
    { status: 'success', title: 'Convites enviados', description: 'Três pessoas receberam acesso ao projeto.' },
    { status: 'warning', title: 'Armazenamento quase cheio', description: 'Restam 2 GB no plano atual.' },
    { status: 'danger', title: 'Falha na sincronização', description: 'Verifique sua conexão e tente novamente.' },
] as const;
export const Status: Story = {
    name: 'Alert · Mensagens de estado',
    render: () => (
        <div className="grid max-w-xl gap-3">
            {notices.map(({ status, title, description }) => (
                <Alert key={status} status={status}>
                    <Alert.Indicator />
                    <Alert.Content>
                        <Alert.Title>{title}</Alert.Title>
                        <Alert.Description>{description}</Alert.Description>
                    </Alert.Content>
                </Alert>
            ))}
        </div>
    ),
};
export const Upload: Story = {
    name: 'ProgressBar · ProgressCircle e Meter',
    render: function UploadProgress() {
        const [value, setValue] = useState(62);
        return (
            <div className="grid max-w-md gap-6">
                <div className="flex items-center gap-4">
                    <ProgressCircle aria-label="Progresso do envio" value={value}>
                        <ProgressCircle.Track>
                            <ProgressCircle.TrackCircle />
                            <ProgressCircle.FillCircle />
                        </ProgressCircle.Track>
                    </ProgressCircle>
                    <ProgressBar className="flex-1" value={value}>
                        <Label>Envio do relatório</Label>
                        <ProgressBar.Output />
                        <ProgressBar.Track>
                            <ProgressBar.Fill />
                        </ProgressBar.Track>
                    </ProgressBar>
                </div>
                <Meter value={value} maxValue={100}>
                    <Label>Espaço usado</Label>
                    <Meter.Output />
                    <Meter.Track>
                        <Meter.Fill />
                    </Meter.Track>
                </Meter>
                <Slider value={value} onChange={(next) => setValue(Array.isArray(next) ? next[0] : next)}>
                    <Label>Simular envio (MB)</Label>
                    <Slider.Output />
                    <Slider.Track>
                        <Slider.Fill />
                        <Slider.Thumb />
                    </Slider.Track>
                </Slider>
            </div>
        );
    },
};
export const Loading: Story = {
    name: 'Skeleton · Spinner',
    render: function LoadingPreview() {
        const [loading, setLoading] = useState(true);
        return (
            <div className="grid max-w-sm gap-5">
                <Switch isSelected={loading} onChange={setLoading}>
                    <Switch.Content>
                        <Switch.Control>
                            <Switch.Thumb />
                        </Switch.Control>
                        Simular carregamento
                    </Switch.Content>
                </Switch>
                <Surface className="flex h-20 items-center gap-3 rounded-lg p-4" aria-busy={loading}>
                    {loading ? (
                        <>
                            <Skeleton className="size-10 shrink-0 rounded-full" />
                            <div className="grid flex-1 gap-2">
                                <Skeleton className="h-4 w-2/3 rounded-lg" />
                                <Skeleton className="h-3 w-1/3 rounded-lg" />
                            </div>
                            <Spinner aria-label="Carregando perfil" />
                        </>
                    ) : (
                        <>
                            <Avatar>
                                <Avatar.Fallback>LM</Avatar.Fallback>
                            </Avatar>
                            <div className="grid">
                                <Typography.Paragraph weight="medium">Lia Martins</Typography.Paragraph>
                                <Typography.Paragraph size="sm" color="muted">
                                    Editora
                                </Typography.Paragraph>
                            </div>
                        </>
                    )}
                </Surface>
            </div>
        );
    },
};
