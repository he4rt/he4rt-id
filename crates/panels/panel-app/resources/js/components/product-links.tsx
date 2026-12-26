import { ArrowUpRight } from 'lucide-react';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import type { Product } from '../lib/types';
import { panelUrls } from '../lib/urls';
import { ProductIcon } from './product-icon';

export function ProductLinks({ products }: { products: Product[] }) {
    return (
        <section aria-label="Produtos He4rt">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2">
                <Typography.Heading level={2}>Produtos He4rt</Typography.Heading>
                <Link
                    href={panelUrls.discovery()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 gap-1 text-sm text-muted"
                >
                    OpenID Connect <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
            </div>
            <ul className="grid min-w-0 gap-3 md:grid-cols-3">
                {products.map(({ clientId, name, origin, description }) => (
                    <li key={clientId} className="min-w-0">
                        <Link
                            href={origin}
                            className="group flex h-full w-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-foreground no-underline transition-colors hover:border-accent/60 hover:bg-accent/5 hover:no-underline focus-visible:outline-2 focus-visible:outline-accent md:relative md:flex-col md:items-start lg:flex-row lg:items-center lg:p-5"
                        >
                            <ProductIcon clientId={clientId} />
                            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className="line-clamp-2 font-semibold tracking-tight wrap-anywhere" title={name}>
                                    {name}
                                </span>
                                <span
                                    className="line-clamp-2 text-sm font-normal wrap-anywhere text-muted"
                                    title={description}
                                >
                                    {description}
                                </span>
                            </span>
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-5 shrink-0 text-muted group-hover:text-accent motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 md:absolute md:top-4 md:right-4 lg:static"
                            />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
