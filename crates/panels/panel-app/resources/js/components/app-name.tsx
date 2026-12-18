import { Typography } from '@/components/ui/typography';
import { Link, usePage } from '@inertiajs/react';
import { Layers } from 'lucide-react';

export function AppName({ href }: { href: string }) {
    const { name } = usePage<{ name: string }>().props;
    return (
        <Link
            href={href}
            prefetch
            className="inline-flex min-h-11 min-w-0 max-w-full items-center gap-2.5 rounded-lg tracking-tight outline-offset-4 focus-visible:outline-2 focus-visible:outline-focus"
        >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Layers className="size-5" aria-hidden="true" />
            </span>
            <Typography.Paragraph truncate weight="semibold" title={name}>
                {name}
            </Typography.Paragraph>
        </Link>
    );
}
