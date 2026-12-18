import { Typography } from '@/components/ui/typography';
import type { ReactNode } from 'react';

export interface PageHeaderProps {
    eyebrow?: string;
    title: string;
    description?: string;
    actions?: ReactNode;
    className?: string;
}

export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
    return (
        <header
            className={`flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between ${className ?? ''}`}
        >
            <div className="min-w-0">
                {eyebrow && (
                    <Typography.Paragraph size="sm" color="muted" truncate className="mb-1" title={eyebrow}>
                        {eyebrow}
                    </Typography.Paragraph>
                )}
                <Typography.Heading level={1} className="line-clamp-2 wrap-anywhere" title={title}>
                    {title}
                </Typography.Heading>
                {description && (
                    <Typography.Paragraph
                        size="sm"
                        color="muted"
                        className="mt-2 max-w-prose text-pretty whitespace-pre-line wrap-anywhere"
                    >
                        {description}
                    </Typography.Paragraph>
                )}
            </div>
            {actions && <div className="flex max-w-full flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
        </header>
    );
}
