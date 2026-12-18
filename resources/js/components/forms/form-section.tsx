import { Typography } from '@/components/ui/typography';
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
                <Typography.Heading level={2} id={titleId}>
                    {title}
                </Typography.Heading>
                {description && <Card.Description>{description}</Card.Description>}
            </Card.Header>
            <Card.Content className="min-w-0">{children}</Card.Content>
        </Card>
    );
}
