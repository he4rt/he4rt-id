import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, CodeXml } from 'lucide-react';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Link as NativeLink } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { Eyebrow } from '../components/eyebrow';
import { HeartMark } from '@/components/heart-mark';
import { panelUrls } from '../lib/urls';
import './account-layout.css';
import './public-layout.css';

type PublicLayoutProps = {
    eyebrow: string;
    title: string;
    highlight?: string;
    description: string;
    actions?: ReactNode;
    aside: ReactNode;
    children?: ReactNode;
};

/** The ID's public pages: a presentation, then the details. */
export function PublicLayout({ eyebrow, title, highlight, description, actions, aside, children }: PublicLayoutProps) {
    const { name, signedIn } = usePage<{ name: string; signedIn: boolean }>().props;
    return (
        <div className="public-layout flex min-h-dvh flex-col">
            <header className="border-b border-border">
                <div className="mx-auto flex min-h-18 w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 sm:px-8">
                    <Link
                        href={panelUrls.landing()}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                    >
                        <HeartMark className="h-6 w-7" />
                        {name}
                    </Link>
                    <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-2 sm:gap-5">
                        <Link
                            href={panelUrls.developersGuide()}
                            prefetch
                            className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                        >
                            Conhecer a integração
                        </Link>
                        <Link
                            href={signedIn ? panelUrls.home() : panelUrls.login()}
                            className={buttonVariants({ variant: 'outline', className: 'min-h-11' })}
                        >
                            {signedIn ? 'Minha conta' : 'Entrar'}
                        </Link>
                    </nav>
                </div>
            </header>
            <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 sm:px-8">
                <section className="public-hero grid min-w-0 items-center gap-8 py-10 md:grid-cols-2 md:py-16 lg:py-20">
                    <div className="min-w-0">
                        <Eyebrow>{eyebrow}</Eyebrow>
                        <Typography.Heading level={1} className="ds-hero-title mt-5 mb-5 wrap-anywhere">
                            {title}
                            {highlight && <span className="block text-accent">{highlight}</span>}
                        </Typography.Heading>
                        <Typography.Paragraph
                            color="muted"
                            className="max-w-[42ch] text-pretty whitespace-pre-line wrap-anywhere lg:text-lg"
                        >
                            {description}
                        </Typography.Paragraph>
                        {actions && <div className="mt-7 flex flex-wrap gap-3">{actions}</div>}
                    </div>
                    {aside}
                </section>
                {children}
            </main>
            <footer className="mx-auto mt-14 w-full max-w-6xl px-4 sm:px-8">
                <div className="flex flex-wrap items-center justify-between gap-x-4 border-t border-border py-4 text-sm">
                    <Link
                        href={panelUrls.developersGuide()}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                    >
                        <CodeXml className="size-4" aria-hidden="true" /> Conhecer a integração
                    </Link>
                    <NativeLink href={panelUrls.discovery()} className="min-h-11 gap-1 text-sm text-muted">
                        Metadados OIDC (JSON) <ArrowUpRight className="size-4" aria-hidden="true" />
                    </NativeLink>
                </div>
            </footer>
        </div>
    );
}
