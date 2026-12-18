import { Typography } from '@/components/ui/typography';
import type { FeatureFlagsProps, FlagChange } from '../types';

const actions: Record<string, string> = {
    activate: 'Ativou',
    deactivate: 'Desativou',
    variant: 'Alterou a variante',
    forget: 'Restaurou o padrão',
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

function target({ teamId, userId }: FlagChange) {
    if (teamId !== null) return `Equipe #${teamId}`;
    if (userId !== null) return `Usuário #${userId}`;
    return 'Global';
}

export function RecentChanges({ changes }: Pick<FeatureFlagsProps, 'changes'>) {
    return (
        <section className="mt-8">
            <Typography.Heading level={2}>Alterações recentes</Typography.Heading>
            {!changes.length && (
                <Typography.Paragraph className="mt-2" size="sm" color="muted">
                    Nenhuma alteração registrada.
                </Typography.Paragraph>
            )}
            <ul className="mt-2 divide-y divide-border">
                {changes.map((change) => (
                    <li
                        key={change.id}
                        className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0">
                            <Typography.Code truncate className="w-fit max-w-full" title={change.name}>
                                {change.name}
                            </Typography.Code>
                            <Typography.Paragraph size="sm" color="muted">
                                Admin #{change.actorId} · {actions[change.operation] ?? change.operation} ·{' '}
                                {target(change)}
                            </Typography.Paragraph>
                        </div>
                        <time dateTime={change.createdAt} className="shrink-0 text-muted tabular-nums">
                            {dateFormat.format(new Date(change.createdAt))}
                        </time>
                    </li>
                ))}
            </ul>
        </section>
    );
}
