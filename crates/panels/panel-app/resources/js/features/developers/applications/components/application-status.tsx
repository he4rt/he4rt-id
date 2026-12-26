import { StatusBadge, type StatusBadgeProps } from '@/components/data-display/status-badge';
import type { Application } from '../types';

const indicators: Record<string, StatusBadgeProps['status']> = {
    active: 'success',
    pending: 'warning',
    rejected: 'danger',
};

export function ApplicationStatus({ app }: { app: Application }) {
    return <StatusBadge status={indicators[app.status] ?? 'default'}>{app.statusLabel}</StatusBadge>;
}
