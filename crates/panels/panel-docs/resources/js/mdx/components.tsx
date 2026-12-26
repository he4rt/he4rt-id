import { Link } from '@inertiajs/react';
import { AlertTriangle, Info } from 'lucide-react';
import type { MDXComponents } from 'mdx/types';
import type { ReactNode } from 'react';
import { Link as NativeLink } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { CodeBlock, CodeTab, CodeTabs } from './code-block';

function Callout({ type, children }: { type?: string; children: ReactNode }) {
    const warning = type === 'warning';
    const Icon = warning ? AlertTriangle : Info;
    return (
        <aside
            className={`flex min-w-0 items-start gap-3 rounded-xl border p-4 ${warning ? 'border-warning/40 bg-warning/5' : 'border-accent/30 bg-accent/5'}`}
        >
            <Icon
                aria-label={warning ? 'Atenção' : 'Informação'}
                className={`mt-1 size-5 shrink-0 ${warning ? 'text-warning' : 'text-accent'}`}
            />
            <div className="min-w-0 space-y-3">{children}</div>
        </aside>
    );
}

function Endpoint({ method, path }: { method: string; path: string }) {
    return (
        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-3">
            <span className="shrink-0 whitespace-nowrap rounded-md bg-accent/10 px-2 py-1 font-mono text-xs font-bold text-accent">
                {method}
            </span>
            <Typography.Code className="min-w-0 bg-transparent wrap-anywhere">{path}</Typography.Code>
        </div>
    );
}

function Steps({ children }: { children: ReactNode }) {
    return <ol className="docs-steps">{children}</ol>;
}

function Step({ title, children }: { title: string; children: ReactNode }) {
    return (
        <li className="relative min-w-0 space-y-3 border-s border-border ps-7 pb-7 last:border-transparent last:pb-0">
            <Typography.Heading level={3} className="text-base font-semibold">
                {title}
            </Typography.Heading>
            {children}
        </li>
    );
}

export const components: MDXComponents = {
    CardGrid: ({ children }: { children: ReactNode }) => <div className="docs-grid">{children}</div>,
    Parameters: ({ children }: { children: ReactNode }) => (
        <div
            className="docs-parameters overflow-auto rounded-xl border border-border"
            tabIndex={0}
            role="region"
            aria-label="Parâmetros"
        >
            {children}
        </div>
    ),
    Response: ({ status, children }: { status: string; children: ReactNode }) => (
        <div className="space-y-3">
            <Typography.Paragraph size="sm" weight="semibold">
                HTTP {status}
            </Typography.Paragraph>
            {children}
        </div>
    ),
    Diagram: ({ children }: { children: ReactNode }) => (
        <figure
            className="overflow-x-auto rounded-xl border border-border bg-surface p-4"
            tabIndex={0}
            aria-label="Diagrama"
        >
            {children}
        </figure>
    ),
    Callout,
    Endpoint,
    Steps,
    Step,
    CodeTabs,
    CodeTab,
    h2: ({ id, children }) => (
        <Typography.Heading id={id} level={2} className="mt-10 scroll-mt-28 text-xl tracking-tight">
            {children}
        </Typography.Heading>
    ),
    h3: ({ id, children }) => (
        <Typography.Heading id={id} level={3} className="mt-7 scroll-mt-28 text-lg">
            {children}
        </Typography.Heading>
    ),
    p: ({ children }) => <Typography.Paragraph className="leading-7">{children}</Typography.Paragraph>,
    a: ({ href, children }) => {
        const className =
            'inline font-medium text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent';
        return href?.startsWith('/docs') && !href.endsWith('.md') ? (
            <Link href={href} prefetch className={className}>
                {children}
            </Link>
        ) : (
            <NativeLink href={href} className={className}>
                {children}
            </NativeLink>
        );
    },
    ul: ({ children }) => <ul className="list-disc space-y-2 ps-5 leading-7 marker:text-accent">{children}</ul>,
    ol: ({ children }) => (
        <ol className="list-decimal space-y-2 ps-6 leading-7 marker:font-semibold marker:text-accent">{children}</ol>
    ),
    pre: CodeBlock,
    code: ({ children, className }) => (
        <Typography.Code className={className ?? 'bg-accent/10 font-mono text-[0.9em] wrap-anywhere'}>
            {children}
        </Typography.Code>
    ),
    blockquote: ({ children }) => <blockquote className="border-s-2 border-accent ps-4">{children}</blockquote>,
};
