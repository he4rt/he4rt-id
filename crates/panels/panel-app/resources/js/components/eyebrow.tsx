import { Typography } from '@/components/ui/typography';

export function Eyebrow({ children }: { children: string }) {
    return (
        <Typography.Paragraph
            size="xs"
            weight="semibold"
            className="flex items-center gap-2.5 tracking-[0.14em] text-accent uppercase"
        >
            <span aria-hidden="true" className="h-0.5 w-5 bg-current" />
            {children}
        </Typography.Paragraph>
    );
}
