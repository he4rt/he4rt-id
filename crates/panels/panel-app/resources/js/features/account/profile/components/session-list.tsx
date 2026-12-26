import { GuideLink } from '../../../../components/guide-link';
import { Form, router } from '@inertiajs/react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { AuthField } from '../../../../components/auth-field';
import { StatusBadge } from '@/components/data-display/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/ui/typography';
import { Laptop, Smartphone } from 'lucide-react';
import type { SessionRow } from '../types';
import { profileUrls } from '../urls';

const activity = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
});

function Device({ device }: { device: SessionRow }) {
    const Icon = ['Android', 'iPhone', 'iPad'].includes(device.platform) ? Smartphone : Laptop;
    const label = `${device.browser} · ${device.platform} · #${device.handle.slice(0, 8)}`;
    return (
        <li data-testid="device" className="flex min-w-0 flex-wrap items-center gap-3 py-4 first:pt-0">
            <div className="flex min-w-0 flex-1 basis-52 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
                    <Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                    <Typography.Paragraph weight="semibold" size="sm" className="wrap-anywhere">
                        {label}
                    </Typography.Paragraph>
                    <Typography.Paragraph color="muted" size="xs">
                        <time dateTime={device.lastActivity}>{activity.format(new Date(device.lastActivity))}</time>
                    </Typography.Paragraph>
                </div>
            </div>
            {device.current ? (
                <StatusBadge status="success">Neste dispositivo</StatusBadge>
            ) : (
                <ConfirmVisit
                    method="delete"
                    action={profileUrls.device(device.handle)}
                    title="Encerrar esta sessão?"
                    description={`Em ${label}, o He4rt ID pedirá um novo login no próximo acesso. Outros aplicativos podem manter sessões próprias.`}
                    trigger={
                        <Button variant="secondary" className="min-h-11 w-full sm:w-auto">
                            Encerrar sessão<span className="sr-only">{` em ${label}`}</span>
                        </Button>
                    }
                    confirmLabel="Encerrar sessão"
                />
            )}
        </li>
    );
}

export function SessionList({ devices }: { devices: SessionRow[] }) {
    return (
        <FormSection
            title="Dispositivos conectados"
            description="Sessões ativas no He4rt ID. Os horários da última atividade seguem o fuso de Brasília."
        >
            {devices.length ? (
                <ul aria-label="Sessões do He4rt ID" className="divide-y divide-border">
                    {devices.map((device) => (
                        <Device key={device.handle} device={device} />
                    ))}
                </ul>
            ) : (
                <Typography.Paragraph size="sm" color="muted" className="pb-4">
                    Nenhuma sessão disponível para consulta.
                </Typography.Paragraph>
            )}
            <Form
                action={profileUrls.otherSessions()}
                method="delete"
                noValidate
                resetOnSuccess
                onSuccess={() => router.flushAll()}
                className="flex flex-col items-start border-t border-border py-5"
            >
                <FormFields>
                    <AuthField
                        name="password"
                        label="Senha para sair dos outros dispositivos"
                        autoComplete="current-password"
                        hint="Você continua neste navegador e seus tokens pessoais continuam válidos. Todos os agentes MCP serão desconectados, mesmo que este seja o único dispositivo."
                    />
                </FormFields>
                <GuideLink href={profileUrls.mcpGuide()}>Como reconectar agentes MCP</GuideLink>
                <SubmitButton
                    variant="secondary"
                    pendingLabel="Encerrando sessões"
                    className="mt-3 min-h-11 w-full sm:w-auto"
                >
                    Sair dos outros dispositivos
                </SubmitButton>
            </Form>
            <div className="border-t border-border pt-5">
                <ConfirmVisit
                    method="delete"
                    action={profileUrls.sessions()}
                    title="Sair de todos os dispositivos?"
                    description="Você sairá do He4rt ID também neste navegador. Todos os agentes MCP precisarão de nova autorização. Seus tokens pessoais continuarão válidos. Outros apps podem manter sessões próprias."
                    trigger={
                        <Button variant="danger-soft" className="min-h-11 w-full sm:w-auto">
                            Sair de todos os dispositivos
                        </Button>
                    }
                    confirmLabel="Sair de todos"
                    destructive
                />
            </div>
        </FormSection>
    );
}
