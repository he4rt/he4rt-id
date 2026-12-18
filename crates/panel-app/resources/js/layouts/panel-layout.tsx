import { Alert, Avatar } from '@heroui/react';
import { Link, usePage } from '@inertiajs/react';
import { LayoutDashboard, ShieldCheck, ShieldUser, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { AppName } from '../components/app-name';
import { LogoutForm } from '../components/logout-form';
import type { Account } from '../lib/types';
import { panelUrls } from '../lib/urls';

const sections = [
    { label: 'Visão geral', href: panelUrls.home(), icon: LayoutDashboard },
    { label: 'Meu perfil', href: panelUrls.profile(), icon: UserRound },
    { label: 'Segurança', href: panelUrls.security(), icon: ShieldCheck },
];

type PanelProps = {
    account: Account;
    title: string;
    children: ReactNode;
};

export function PanelLayout({ account, title, children }: PanelProps) {
    const {
        url,
        props: { status },
    } = usePage();
    const current = url.split(/[?#]/)[0];
    return (
        <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr] xl:grid-cols-[18rem_1fr]">
            <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-7 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:overflow-auto lg:border-r lg:border-b-0 lg:px-5 lg:py-7">
                <div className="min-w-0 flex-1 lg:flex-none lg:px-3">
                    <AppName href={panelUrls.home()} />
                </div>
                <nav
                    aria-label="Menu principal"
                    className="order-last flex w-full flex-wrap gap-1 text-sm font-medium lg:order-none lg:mt-8 lg:flex-col"
                >
                    {sections.map(({ label, href, icon: Icon }) => (
                        <Link
                            key={href}
                            href={href}
                            prefetch
                            aria-current={href === current ? 'page' : undefined}
                            className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-1 text-xs whitespace-nowrap text-foreground/75 transition-colors hover:bg-default/60 aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-soft-foreground sm:gap-3 sm:px-4 sm:text-sm lg:flex-none lg:justify-start"
                        >
                            <Icon aria-hidden="true" className="hidden size-4 min-[365px]:block" />
                            {label}
                        </Link>
                    ))}
                    {account.canAdmin && (
                        <a
                            href={panelUrls.admin()}
                            className="flex min-h-11 w-full items-center justify-center gap-3 rounded-xl px-4 text-foreground/75 hover:bg-default/60 lg:justify-start"
                        >
                            <ShieldUser aria-hidden="true" className="size-4" />
                            Administração
                        </a>
                    )}
                </nav>
                <div className="hidden min-w-0 items-center gap-3 border-t border-border px-3 pt-5 lg:mt-auto lg:flex">
                    <Avatar className="shrink-0" color="accent">
                        <Avatar.Fallback>{Array.from(account.name)[0]?.toUpperCase()}</Avatar.Fallback>
                    </Avatar>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" title={account.name}>
                            {account.name}
                        </p>
                        <p className="truncate text-xs text-muted" title={account.email}>
                            {account.email}
                        </p>
                    </div>
                </div>
                <LogoutForm />
            </header>
            <main className="mx-auto w-full min-w-0 max-w-5xl px-5 py-8 sm:p-10 lg:py-14 xl:px-16">
                <h1 className="mb-7 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
                {typeof status === 'string' && (
                    <Alert role="status" status="success" className="mb-5">
                        <Alert.Indicator />
                        <Alert.Content>
                            <Alert.Description>{status}</Alert.Description>
                        </Alert.Content>
                    </Alert>
                )}
                {children}
            </main>
        </div>
    );
}
