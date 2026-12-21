import { StatusBadge, type StatusBadgeProps } from '@/components/data-display/status-badge';
import type { Label, State } from '../types';

const colors: Record<State, StatusBadgeProps['status']> = {
    received: 'success',
    delivered: 'success',
    sent: 'accent',
    clicked: 'accent',
    opened: 'accent',
    pending: 'default',
    accepted: 'accent',
    scheduled: 'default',
    unknown: 'default',
    delayed: 'warning',
    bounced: 'danger',
    complained: 'danger',
    failed: 'danger',
    suppressed: 'danger',
};

export function MailState({ state }: { state: Label<State> }) {
    return <StatusBadge status={colors[state.value]}>{state.label}</StatusBadge>;
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
export function MailTime({ date }: { date: string }) {
    return (
        <time dateTime={date} className="text-xs text-muted tabular-nums">
            {dateFormat.format(new Date(date))}
        </time>
    );
}
