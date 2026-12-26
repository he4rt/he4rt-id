import { Link } from '@inertiajs/react';
import { Typography } from '@/components/ui/typography';
import type { Change, Listing, SignIn } from '../types';
import { urls } from '../urls';

const format = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
    timeZone: 'America/Sao_Paulo',
});
const link = 'inline-flex min-h-11 min-w-0 items-center text-accent underline underline-offset-4 wrap-anywhere';

function Target({ entry, known }: { entry: SignIn | Change; known: boolean }) {
    const target = 'target' in entry ? entry.target : entry.clientId;
    if (known) {
        const type = 'operation' in entry ? entry.operation.value.split('.')[0] : 'client';
        if ((type === 'account' || type === 'admin') && /^\d+$/.test(target)) {
            return (
                <Link prefetch className={link} href={urls.section('accounts', { search: target })}>
                    Conta #{target}
                </Link>
            );
        }
        if (type === 'client' && target && target.length <= 120) {
            return (
                <Link prefetch className={link} href={urls.section('clients', { filters: { client: target } })}>
                    Aplicação {target}
                </Link>
            );
        }
    }
    return <span className="min-w-0 wrap-anywhere">{target}</span>;
}

export function Log({ section }: { section: Extract<Listing, { value: 'activity' | 'audit' }> }) {
    const codes = section.value === 'audit' ? section.data.operations.map((operation) => operation.value) : [];
    return (
        <>
            <Typography.Paragraph size="sm" color="muted">
                Do evento mais recente ao mais antigo, em horário de Brasília.
            </Typography.Paragraph>
            <ol className="min-w-0 divide-y divide-border">
                {section.data.rows.map((entry) => {
                    const audit = 'operation' in entry;
                    const user = audit ? entry.actor : entry.account;
                    const known = !audit || codes.includes(entry.operation.value);
                    return (
                        <li
                            key={entry.id}
                            className="flex min-w-0 flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                        >
                            <div className="min-w-0">
                                <Typography.Paragraph weight="medium" className="wrap-anywhere">
                                    {audit ? entry.operation.label : entry.action}
                                    {audit && !known && ' · ' + entry.operation.value}
                                </Typography.Paragraph>
                                <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                                    {user === null ? (
                                        <span>Console do servidor</span>
                                    ) : (
                                        <Link
                                            prefetch
                                            className={link}
                                            href={urls.section('accounts', { search: String(user) })}
                                        >
                                            {audit ? 'Operador' : 'Conta'} #{user}
                                        </Link>
                                    )}
                                    <Target entry={entry} known={known} />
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
