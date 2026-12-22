import { Link, usePage } from '@inertiajs/react';
import { CodeXml, ExternalLink, ShieldCheck, UserRound } from 'lucide-react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { Avatar } from '@/components/ui/avatar';
import { Link as NativeLink } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { IdentityAvatar } from '../components/identity-avatar';
import { LogoutForm } from '../components/logout-form';
import { panelUrls } from '../lib/urls';
import type { PanelProps } from './panel-layout';
import './account-layout.css';

const tabs = [
    { title: 'Meu perfil', url: panelUrls.profile(), icon: UserRound },
    { title: 'Segurança', url: panelUrls.security(), icon: ShieldCheck },
    { title: 'Developers', url: panelUrls.developers(), icon: CodeXml },
];

export function IdentityLayout({ account, title, children }: PanelProps) {
    const {
        url,
        props: { status, name },
    } = usePage<{ name: string }>();
    const current = url.split(/[?#]/)[0];

    return (
        <div className="min-h-dvh bg-linear-to-b from-accent/5 via-background to-background">
            <header className="border-b border-border">
                <div className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 sm:px-8">
                    <NativeLink
                        href={panelUrls.home()}
                        className="min-h-11 gap-2 font-bold tracking-tight text-foreground hover:no-underline"
                    >
                        <svg aria-hidden="true" viewBox="0 0 32 28" className="h-6 w-7 fill-accent">
                            <path d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z" />
                        </svg>
                        {name}
                    </NativeLink>
                    <div className="flex items-center gap-3">
                        {account.canAdmin && (
                            <NativeLink href={panelUrls.identityAdmin()} className="min-h-11 gap-1 text-sm text-muted">
                                Admin <ExternalLink className="size-4" aria-hidden="true" />
                            </NativeLink>
                        )}
                        <LogoutForm />
                    </div>
                </div>
            </header>
            <main className="mx-auto min-w-0 max-w-6xl px-4 pt-6 pb-12 sm:px-8 sm:pt-10">
                <div className="mb-7 flex min-w-0 flex-col gap-5 border-b border-border pb-3 md:mb-9 md:flex-row md:items-center md:justify-between md:pb-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <Avatar color="accent" className="size-11 shrink-0">
                            <Avatar.Fallback>
                                <IdentityAvatar avatar={account.avatar} name={account.name} />
                            </Avatar.Fallback>
                        </Avatar>
                        <div className="min-w-0">
                            <Typography.Paragraph truncate weight="semibold" title={account.name}>
                                {account.name}
                            </Typography.Paragraph>
                            <Typography.Paragraph truncate size="sm" color="muted" title={account.email}>
                                {account.email}
                            </Typography.Paragraph>
                        </div>
                    </div>
                    <nav aria-label="Minha conta" className="flex shrink-0 gap-1">
                        {tabs.map(({ title: label, url: href, icon: Icon }) => (
                            <Link
                                key={href}
                                href={href}
                                prefetch
                                aria-current={current === href || current.startsWith(href + '/') ? 'page' : undefined}
                                className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg px-1 text-xs font-semibold whitespace-nowrap text-muted hover:bg-default/60 aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent sm:px-4 sm:text-sm"
                            >
                                <Icon aria-hidden="true" className="hidden size-4 sm:block" />
                                {label}
                            </Link>
                        ))}
                    </nav>
                </div>
                <Typography.Heading level={1} className="mb-6 tracking-tight wrap-anywhere">
                    {title}
                </Typography.Heading>
                {typeof status === 'string' && (
                    <StatusAlert status="success" className="mb-5">
                        {status}
                    </StatusAlert>
                )}
                {children}
            </main>
        </div>
    );
}
