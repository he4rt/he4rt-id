import { Typography } from '@/components/ui/typography';
interface Props {
    error: {
        status: number;
        message: string;
    };
}

export function ErrorPage({ error }: Props) {
    return (
        <div className="flex min-h-dvh items-center justify-center bg-background px-6">
            <main className="flex items-center gap-4 text-muted">
                <Typography.Heading level={1} className="border-r border-border pr-4">
                    {error.status}
                </Typography.Heading>
                <Typography.Paragraph size="sm" color="muted">
                    {error.message}
                </Typography.Paragraph>
            </main>
        </div>
    );
}
