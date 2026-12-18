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
                    <p className="mb-1 truncate text-sm text-muted" title={eyebrow}>
                        {eyebrow}
                    </p>
                )}
                <h1 className="ds-page-title line-clamp-2 wrap-anywhere" title={title}>
                    {title}
                </h1>
                {description && (
                    <p className="mt-2 max-w-prose text-sm text-pretty whitespace-pre-line text-muted wrap-anywhere">
                        {description}
                    </p>
                )}
            </div>
            {actions && <div className="flex max-w-full flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
        </header>
    );
}
