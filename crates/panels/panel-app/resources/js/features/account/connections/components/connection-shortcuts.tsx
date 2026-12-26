import { Button } from '@/components/ui/button';
import { GuideLink } from '../../../../components/guide-link';
import type { ConnectionsPage } from '../types';
import { urls } from '../urls';

export function ConnectionShortcuts({
    grants,
    agents,
    activity,
}: Pick<ConnectionsPage, 'grants' | 'agents' | 'activity'>) {
    const sections = [
        { id: 'aplicacoes', label: 'Aplicações', count: grants.length },
        { id: 'agentes', label: 'Agentes MCP', count: agents.length },
        { id: 'atividade', label: 'Atividade', count: activity.length },
    ];
    return (
        <nav aria-label="Nesta página" className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
            <GuideLink href={urls.mcpGuide()}>Ver guia do MCP</GuideLink>
            <div className="grid flex-1 grid-cols-3 gap-2">
                {sections.map(({ id, label, count }) => (
                    <Button
                        key={id}
                        variant="secondary"
                        fullWidth
                        className="h-auto min-h-11 min-w-0 flex-col gap-1 rounded-lg px-1 py-2 text-xs sm:flex-row sm:gap-2 sm:text-sm"
                        onPress={() => document.getElementById(id)?.focus()}
                    >
                        {label}
                        <span className="text-accent tabular-nums">{count}</span>
                    </Button>
                ))}
            </div>
        </nav>
    );
}
