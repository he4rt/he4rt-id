import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { urls } from '../urls';

export function BackLink() {
    return (
        <Link
            href={urls.index()}
            prefetch
            className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent"
        >
            <ArrowLeft aria-hidden="true" className="size-4" /> Minhas aplicações
        </Link>
    );
}
