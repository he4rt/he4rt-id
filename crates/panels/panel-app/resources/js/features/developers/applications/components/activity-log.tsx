import { History } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { Activity, Application } from '../types';

const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'America/Sao_Paulo',
});

export function ActivityLog({
    applications,
    activity,
    filtered,
}: {
    applications: Application[];
    activity: Activity[];
    filtered: boolean;
}) {
    const names = new Map(
        applications.map((app) => [
            app.clientId,
            app.name + (app.environment === 'production' ? ' · Produção' : ' · Teste') + ' · ' + app.project,
        ]),
    );
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading level={2} className="flex items-center gap-2">
                <History aria-hidden="true" className="size-5 text-accent" /> Atividade recente
            </Typography.Heading>
            {activity.length ? (
                <>
                    <Typography.Paragraph size="sm" color="muted">
                        {filtered ? 'Filtrando os últimos 30 eventos da conta' : 'Até 30 eventos da conta'} · Horário de
                        Brasília
                    </Typography.Paragraph>
                    <ol className="min-w-0 divide-y divide-border">
                        {activity.map((entry) => (
                            <li
                                key={entry.id}
                                className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-3"
                            >
                                <div className="min-w-0">
                                    <Typography.Paragraph size="sm" weight="semibold" className="wrap-anywhere">
                                        {entry.action}
                                    </Typography.Paragraph>
                                    <Typography.Paragraph size="xs" color="muted" truncate title={entry.clientId}>
                                        {names.get(entry.clientId) ?? entry.clientId}
                                    </Typography.Paragraph>
                                </div>
                                <time className="text-xs text-muted tabular-nums" dateTime={entry.occurredAt}>
                                    {date.format(new Date(entry.occurredAt))}
                                </time>
                            </li>
                        ))}
                    </ol>
                </>
            ) : (
                <Typography.Paragraph size="sm" color="muted">
                    {filtered
                        ? 'Nenhum dos últimos 30 eventos corresponde aos filtros.'
                        : 'Aqui você verá os acessos e as autorizações das suas aplicações.'}
                </Typography.Paragraph>
            )}
        </Card>
    );
}
