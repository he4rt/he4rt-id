import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { PageInfo } from '../types';
import { articleUrl } from '../urls';

export function ArticleFooter({ previous, next }: { previous?: PageInfo; next?: PageInfo }) {
    const style =
        'group grid min-h-20 gap-1 rounded-xl border border-border px-4 py-3 text-sm hover:border-accent/60 hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-focus';
    return (
        <nav aria-label="Continue lendo" className="mt-14 grid gap-3 border-t border-border pt-6 sm:grid-cols-2">
            {previous && (
                <Link prefetch href={articleUrl(previous.slug)} rel="prev" className={style}>
                    <span className="flex items-center gap-2 text-xs text-muted">
                        <ArrowLeft className="size-4 text-accent" aria-hidden="true" /> Anterior
                    </span>
                    <span className="font-semibold wrap-anywhere group-hover:text-accent">{previous.title}</span>
                </Link>
            )}
            {next && (
                <Link
                    prefetch
                    href={articleUrl(next.slug)}
                    rel="next"
                    className={`${style} justify-items-end text-end sm:col-start-2`}
                >
                    <span className="flex items-center gap-2 text-xs text-muted">
                        Próximo <ArrowRight className="size-4 text-accent" aria-hidden="true" />
                    </span>
                    <span className="font-semibold wrap-anywhere group-hover:text-accent">{next.title}</span>
                </Link>
            )}
        </nav>
    );
}
