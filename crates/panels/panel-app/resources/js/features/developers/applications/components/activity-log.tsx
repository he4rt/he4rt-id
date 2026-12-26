import { History } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { Activity } from '../types';
import { GuideLink } from '../../../../components/guide-link';
import { urls } from '../urls';

const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'America/Sao_Paulo',
});

export function ActivityLog({ activity }: { activity: Activity[] }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading level={2} className="flex items-center gap-2">
                <History aria-hidden="true" className="size-5 text-accent" /> Atividade recente
            </Typography.Heading>
            <GuideLink href={urls.errorsGuide()}>Diagnosticar falha de integração</GuideLink>
            {activity.length ? (
                <>
                    <Typography.Paragraph size="sm" color="muted">
                        Até 30 eventos · Horário de Brasília
                    </Typography.Paragraph>
                    <ol className="min-w-0 divide-y divide-border">
                        {activity.map((entry) => (
                            <li
                                key={entry.id}
                                className="flex min-w-0 flex-wrap items-center justify-between gap-2 py-3"
                            >
                                <Typography.Paragraph size="sm" weight="semibold" className="min-w-0 wrap-anywhere">
                                    {entry.action}
                                </Typography.Paragraph>
                                <time className="text-xs text-muted tabular-nums" dateTime={entry.occurredAt}>
                                    {date.format(new Date(entry.occurredAt))}
                                </time>
                            </li>
                        ))}
                    </ol>
                </>
            ) : (
                <Typography.Paragraph size="sm" color="muted">
                    Aqui você verá os acessos e as autorizações desta aplicação.
                </Typography.Paragraph>
            )}
        </Card>
    );
}
