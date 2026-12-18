import { Typography } from '@/components/ui/typography';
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
                <Typography.Heading level={2} className="min-w-0" truncate title={title}>
                    {title}
                </Typography.Heading>
            </Card.Header>
            <Card.Content className="min-w-0 gap-1">
                <Typography.Paragraph truncate className="ds-display tabular-nums" title={value}>
                    {value}
                </Typography.Paragraph>
                {description && (
                    <Card.Description className="line-clamp-2 wrap-anywhere" title={description}>
                        {description}
                    </Card.Description>
                )}
            </Card.Content>
        </Card>
    );
}
