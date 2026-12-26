import { Link, usePage } from '@inertiajs/react';
import { CodeXml, House, ShieldCheck, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { Avatar } from '@/components/ui/avatar';
import { Typography } from '@/components/ui/typography';
import { HeartMark } from '@/components/heart-mark';
import { IdentityAvatar } from '../components/identity-avatar';
import { UserMenu } from '../components/user-menu';
import { panelUrls } from '../lib/urls';
import type { PanelProps } from './panel-layout';
import './account-layout.css';

const tabs = [
    { title: 'Início', url: panelUrls.home(), icon: House },
    { title: 'Meu perfil', url: panelUrls.profile(), icon: UserRound },
    { title: 'Segurança', url: panelUrls.security(), icon: ShieldCheck },
    { title: 'Minhas aplicações', url: panelUrls.developers(), icon: CodeXml },
];

function currentTab(url: string, current: string, component: string) {
    if (url === panelUrls.security() && component === 'profile/tokens') return 'true';
    if (current === url) return 'page';
    const isSection = url !== panelUrls.home();
    return isSection && current.startsWith(url + '/') ? 'true' : undefined;
}

function Navigation() {
    const page = usePage();
    const current = page.url.split(/[?#]/)[0];
    return (
        <nav aria-label="Minha conta" className="order-last flex w-full justify-center gap-1 lg:order-none lg:w-auto">
            {tabs.map(({ title, url, icon: Icon }) => (
                <Link
                    key={url}
                    href={url}
                    prefetch
                    aria-current={currentTab(url, current, page.component)}
                    className="flex min-h-11 flex-auto flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-default/60 focus-visible:outline-2 focus-visible:outline-accent aria-[current]:bg-accent/10 aria-[current]:text-accent sm:flex-row sm:gap-2 sm:px-3 sm:text-sm xl:px-4"
                >
                    <Icon aria-hidden="true" className="size-4" />
                    {title}
                </Link>
            ))}
        </nav>
    );
}

function AccountHeader({ account, title, securityStatus }: Omit<IdentityProps, 'children'>) {
    const heading = (
        <Typography.Heading level={1} className="tracking-tight wrap-anywhere">
            {title}
        </Typography.Heading>
    );
    if (!securityStatus) return <div className="mb-6">{heading}</div>;
    return (
        <div className="relative mb-4 flex min-w-0 flex-col gap-5 overflow-hidden rounded-2xl border border-accent/20 bg-linear-to-r from-surface to-accent/10 p-5 sm:p-7">
            <div className="flex min-w-0 flex-col items-start gap-y-2 sm:max-w-3/4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
                {heading}
                {securityStatus}
            </div>
            <div className="flex min-w-0 items-center gap-3 sm:max-w-3/4">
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
            <img
                src={panelUrls.identityPass()}
                width="660"
                height="500"
                alt=""
                className="pointer-events-none absolute top-2 right-1 w-20 sm:top-1/2 sm:right-4 sm:w-1/4 sm:max-w-60 sm:-translate-y-1/2 lg:right-10"
            />
        </div>
    );
}

type IdentityProps = PanelProps & { securityStatus?: ReactNode };

export function IdentityLayout({ account, title, children, securityStatus }: IdentityProps) {
    const {
        props: { status, name },
        flash,
    } = usePage<{ name: string }>();
    const message = typeof flash.status === 'string' ? flash.status : status;

    return (
        <div className="min-h-dvh bg-linear-to-b from-accent/5 via-background to-background">
            <header className="border-b border-border">
                <div className="mx-auto flex min-h-18 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-8">
                    <Link
                        href={panelUrls.home()}
                        prefetch
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-accent"
                    >
                        <HeartMark className="h-6 w-7" />
                        {name}
                    </Link>
                    <Navigation />
                    <UserMenu account={account} />
                </div>
            </header>
            <main className="mx-auto min-w-0 max-w-6xl px-4 pt-6 pb-12 sm:px-8 sm:pt-9">
                <AccountHeader account={account} title={title} securityStatus={securityStatus} />
                {typeof message === 'string' && (
                    <StatusAlert status="success" className="mb-5">
                        {message}
                    </StatusAlert>
                )}
                {children}
            </main>
        </div>
    );
}
