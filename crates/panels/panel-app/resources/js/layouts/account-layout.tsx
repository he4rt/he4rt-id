import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import './account-layout.css';
import { StatusAlert } from '@/components/feedback/status-alert';
import { usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import { AppName } from '../components/app-name';
import { LayersArt } from '../components/layers-art';
import { panelUrls } from '../lib/urls';

type AccountLayoutProps = {
    title: string;
    description: string;
    children: ReactNode;
    footer?: ReactNode;
};

export function AccountLayout({ title, description, children, footer }: AccountLayoutProps) {
    const { status, name, he4rtId } = usePage<{ name: string; he4rtId: boolean }>().props;
    if (he4rtId) {
        return (
            <main className="account-layout identity-layout">
                <div className="identity-frame">
                    <div className="identity-intro">
                        <Link href={panelUrls.landing()} aria-label={name} className="identity-brand">
                            <svg aria-hidden="true" viewBox="0 0 32 28" className="h-7 w-8 fill-accent">
                                <path d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z" />
                            </svg>
                            <span>{name}</span>
                        </Link>
                        <img src={panelUrls.identityPass()} className="identity-art" width="660" height="500" alt="" />
                        <Typography.Paragraph className="identity-caption">
                            Uma conta. <span className="text-accent">Toda a He4rt.</span>
                        </Typography.Paragraph>
                    </div>
                    <div className="account-panel w-full min-w-0 max-w-md">
                        <div className="account-content rounded-2xl border border-border bg-surface p-5 sm:p-8">
                            <Typography.Heading
                                level={1}
                                tabIndex={-1}
                                className="wrap-anywhere tracking-tight outline-none"
                            >
                                {title}
                            </Typography.Heading>
                            <Typography.Paragraph color="muted" size="sm" className="mt-2 text-pretty">
                                {description}
                            </Typography.Paragraph>
                            {typeof status === 'string' && (
                                <StatusAlert status="success" className="mt-3">
                                    {status}
                                </StatusAlert>
                            )}
                            <div className="mt-6">{children}</div>
                            {footer && <div className="mt-5 border-t border-border pt-5 text-center">{footer}</div>}
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <div className="account-layout mx-auto flex min-h-svh max-w-7xl flex-col bg-surface text-foreground lg:grid lg:grid-cols-[0.94fr_1.06fr] lg:gap-6 lg:p-6">
            <header className="relative flex min-w-0 justify-center overflow-hidden px-6 pt-8 lg:sticky lg:top-6 lg:h-[calc(100svh-3rem)] lg:items-start lg:justify-start lg:self-start lg:rounded-3xl lg:bg-accent-soft/45 lg:p-9">
                <AppName href={panelUrls.landing()} />
                <LayersArt className="pointer-events-none absolute top-[53%] left-1/2 hidden max-h-[76%] w-full -translate-1/2 text-accent [mask-image:radial-gradient(closest-side,currentColor_65%,transparent)] lg:block" />
            </header>
            <main className="account-panel flex min-w-0 flex-1 items-center justify-center px-6 py-10 sm:px-12">
                <div className="account-content w-full min-w-0 max-w-sm">
                    <Typography.Heading level={1} tabIndex={-1} className="outline-none">
                        {title}
                    </Typography.Heading>
                    {typeof status === 'string' ? (
                        <StatusAlert status="success" className="mt-3">
                            {status}
                        </StatusAlert>
                    ) : (
                        <Typography.Paragraph color="muted" className="mt-2 text-pretty">
                            {description}
                        </Typography.Paragraph>
                    )}
                    <div className="mt-8">{children}</div>
                    {footer && <div className="mt-5 text-center text-sm text-foreground/75">{footer}</div>}
                </div>
            </main>
        </div>
    );
}
