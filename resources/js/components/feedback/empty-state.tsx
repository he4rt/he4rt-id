import { Typography } from '@/components/ui/typography';
import { EmptyState as HeroEmptyState } from '@/components/ui/empty-state';
import { Inbox, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
    title: string;
    description?: string;
    action?: ReactNode;
    icon?: LucideIcon;
}

export function EmptyState({ title, description, action, icon: Icon = Inbox }: EmptyStateProps) {
    return (
        <HeroEmptyState className="flex min-w-0 flex-col items-center gap-4 px-4 py-10 text-center">
            <span className="grid size-12 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                <Icon aria-hidden="true" className="size-6" />
            </span>
            <div className="w-full max-w-sm" role="status">
                <Typography.Paragraph
                    weight="semibold"
                    align="center"
                    className="line-clamp-2 wrap-anywhere"
                    title={title}
                >
                    {title}
                </Typography.Paragraph>
                {description && (
                    <Typography.Paragraph
                        align="center"
                        size="sm"
                        color="muted"
                        className="mt-1 text-balance whitespace-pre-line wrap-anywhere"
                    >
                        {description}
                    </Typography.Paragraph>
                )}
            </div>
            {action}
        </HeroEmptyState>
    );
}
