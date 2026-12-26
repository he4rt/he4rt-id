import { History, LayoutGrid } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { Activity } from '../types';

const date = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
});

export function RecentActivity({ activity }: { activity: Activity[] }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading
                level={2}
                id="atividade"
                tabIndex={-1}
                className="flex scroll-mt-6 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
                <History className="size-5 text-accent" aria-hidden="true" />
                Atividade recente
            </Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                Até 8 eventos dos últimos 30 dias, no horário de Brasília.
            </Typography.Paragraph>
            {activity.length ? (
                <ol className="min-w-0 divide-y divide-border">
                    {activity.map(({ id, name, action, occurredAt }) => (
                        <li
                            key={id}
                            className="flex min-w-0 items-center gap-3 py-4 last:pb-0 max-[370px]:flex-wrap max-[370px]:gap-y-1"
                        >
                            <LayoutGrid
                                aria-hidden="true"
                                className="size-10 shrink-0 rounded-lg bg-accent/10 p-2.5 text-accent"
                            />
                            <div className="min-w-0 flex-1">
                                <Typography.Paragraph weight="semibold" truncate title={name}>
                                    {name}
                                </Typography.Paragraph>
                                <Typography.Paragraph
                                    color="muted"
                                    size="sm"
                                    title={action}
                                    className="line-clamp-2 wrap-anywhere"
                                >
                                    {action}
                                </Typography.Paragraph>
                            </div>
                            <time
                                dateTime={occurredAt}
                                className="max-w-19 text-right text-xs text-muted tabular-nums max-[370px]:ml-13 max-[370px]:max-w-full max-[370px]:basis-full max-[370px]:text-left"
                            >
                                {date.format(new Date(occurredAt))}
                            </time>
                        </li>
                    ))}
                </ol>
            ) : (
                <EmptyState
                    title="Nenhuma atividade registrada"
                    description="Seus logins e decisões de acesso aparecerão aqui."
                    icon={History}
                />
            )}
        </Card>
    );
}
