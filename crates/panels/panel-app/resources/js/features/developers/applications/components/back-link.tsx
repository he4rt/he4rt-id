import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { restoreOrigin } from '../hooks/use-application-list';
import { urls } from '../urls';

export function BackLink() {
    return (
        <Link
            href={urls.index()}
            onBefore={restoreOrigin}
            prefetch
            className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
        >
            <ArrowLeft aria-hidden="true" className="size-4" /> Minhas aplicações
        </Link>
    );
}
