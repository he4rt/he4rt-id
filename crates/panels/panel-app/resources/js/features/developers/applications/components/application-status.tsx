import { StatusBadge, type StatusBadgeProps } from '@/components/data-display/status-badge';

const states: Record<string, { label: string; status: StatusBadgeProps['status'] }> = {
    active: { label: 'Ativa', status: 'success' },
    pending: { label: 'Em revisão', status: 'warning' },
    disabled: { label: 'Desativada', status: 'default' },
    rejected: { label: 'Rejeitada', status: 'default' },
    creating: { label: 'Cadastrando', status: 'default' },
    rotating: { label: 'Trocando segredo', status: 'default' },
};

export function ApplicationStatus({ status }: { status: string }) {
    const state = states[status] ?? { label: 'Indisponível', status: 'default' };
    return <StatusBadge status={state.status}>{state.label}</StatusBadge>;
}
