import { type ReactNode, useId } from 'react';
import { Card } from '@/components/ui/card';

export type FormSectionProps = {
    title: string;
    description?: string;
    children: ReactNode;
};

export function FormSection({ title, description, children }: FormSectionProps) {
    const titleId = useId();

    return (
        <Card
            role="region"
            aria-labelledby={titleId}
            className="ds-panel-padding gap-6 border border-border shadow-none xl:grid xl:grid-cols-[1fr_1.45fr] xl:gap-12"
        >
            <Card.Header className="min-w-0 gap-1.5 wrap-anywhere">
                <Card.Title
                    id={titleId}
                    render={(props) => <h2 {...props} />}
                    className="text-lg font-semibold tracking-tight"
                >
                    {title}
                </Card.Title>
                {description && (
                    <Card.Description className="text-sm leading-relaxed text-foreground/70">
                        {description}
                    </Card.Description>
                )}
            </Card.Header>
            <Card.Content className="min-w-0">{children}</Card.Content>
        </Card>
    );
}
