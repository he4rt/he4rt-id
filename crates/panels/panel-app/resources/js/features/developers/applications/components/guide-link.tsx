import { ExternalLink } from 'lucide-react';
import { Link } from '@/components/ui/link';

export function GuideLink({ href, children }: { href: string; children: string }) {
    return (
        <Link
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={children + ' (abre em nova aba)'}
            className="inline-flex min-h-11 max-w-full items-center gap-1.5 self-start justify-self-start text-sm underline underline-offset-4"
        >
            <span>
                {children}
                <span className="sr-only"> (abre em nova aba)</span>
            </span>
            <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
        </Link>
    );
}
