import type { FeatureFlagsProps } from '../types';

const actions: Record<string, string> = {
    activate: 'Ativou',
    deactivate: 'Desativou',
    variant: 'Alterou a variante',
    forget: 'Restaurou o padrão',
};

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function RecentChanges({ changes }: Pick<FeatureFlagsProps, 'changes'>) {
    return (
        <section className="mt-8">
            <h2 className="font-semibold">Alterações recentes</h2>
            {!changes.length && <p className="mt-2 text-sm text-muted">Nenhuma alteração registrada.</p>}
            <ul className="mt-2 divide-y divide-border">
                {changes.map((change) => (
                    <li
                        key={change.id}
                        className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0">
                            <p className="truncate font-mono" title={change.name}>
                                {change.name}
                            </p>
                            <p className="text-muted">
                                Admin #{change.actorId} · {actions[change.operation] ?? change.operation} ·{' '}
                                {change.userId === null ? 'Global' : `Usuário #${change.userId}`}
                            </p>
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
