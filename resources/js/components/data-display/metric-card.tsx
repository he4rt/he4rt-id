import { Card } from '@/components/ui/card';
import type { LucideIcon } from 'lucide-react';

export interface MetricCardProps {
    title: string;
    value: string;
    icon?: LucideIcon;
    description?: string;
    className?: string;
}

export function MetricCard({ title, value, icon: Icon, description, className }: MetricCardProps) {
    return (
        <Card className={`ds-panel-padding min-w-0 gap-3 border border-border shadow-none ${className ?? ''}`}>
            <Card.Header className="flex-row items-center gap-2">
                {Icon && <Icon aria-hidden="true" className="size-5 shrink-0 text-accent" />}
                <Card.Title render={(props) => <h2 {...props} />} className="min-w-0 truncate" title={title}>
                    {title}
                </Card.Title>
            </Card.Header>
            <Card.Content className="min-w-0 gap-1">
                <p className="truncate text-3xl font-semibold tracking-tight tabular-nums" title={value}>
                    {value}
                </p>
                {description && (
                    <Card.Description className="line-clamp-2 wrap-anywhere" title={description}>
                        {description}
                    </Card.Description>
                )}
            </Card.Content>
        </Card>
    );
}
