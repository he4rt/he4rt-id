import { Link } from '@inertiajs/react';
import { Typography } from '@/components/ui/typography';
import type { Listing } from '../types';
import { urls } from '../urls';

const format = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'America/Sao_Paulo',
});

export function Log({ section }: { section: Extract<Listing, { value: 'activity' | 'audit' }> }) {
    const audit = section.value === 'audit';
    return (
        <>
            <Typography.Paragraph size="sm" color="muted">
                Do evento mais recente ao mais antigo, em horário de Brasília.
            </Typography.Paragraph>
            <ol className="min-w-0 divide-y divide-border">
                {section.data.rows.map((entry) => {
                    const user = 'actor' in entry ? entry.actor : entry.account;
                    const title = 'operation' in entry ? entry.operation.label : entry.action;
                    const target = 'target' in entry ? entry.target : entry.clientId;
                    const accountTarget =
                        'operation' in entry && /^(admin|account|instructor)\./.test(entry.operation.value);
                    return (
                        <li
                            key={entry.id}
                            className="flex min-w-0 flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                        >
                            <div className="min-w-0">
                                <Typography.Paragraph weight="medium" className="wrap-anywhere">
                                    {title}
                                </Typography.Paragraph>
                                <div className="text-sm text-muted">
                                    {user === null ? (
                                        <span>Console do servidor</span>
                                    ) : (
                                        <Link
                                            prefetch
                                            className="text-accent hover:underline"
                                            href={urls.section('accounts', String(user))}
                                        >
                                            {audit ? 'Operador' : 'Conta'} #{user}
                                        </Link>
                                    )}
                                    <span className="wrap-anywhere">
                                        {' '}
                                        · {accountTarget ? 'Conta #' : ''}
                                        {target}
                                    </span>
                                </div>
                            </div>
                            <time dateTime={entry.at} className="shrink-0 text-xs text-muted tabular-nums">
                                {format.format(new Date(entry.at))}
                            </time>
                        </li>
                    );
                })}
            </ol>
        </>
    );
}
