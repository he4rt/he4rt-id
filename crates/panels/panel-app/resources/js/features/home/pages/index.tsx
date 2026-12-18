import { Typography } from '@/components/ui/typography';
import { Card } from '@/components/ui/card';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, CalendarDays, ShieldCheck, UserRound } from 'lucide-react';
import { LayersArt } from '../../../components/layers-art';
import { PanelLayout } from '../../../layouts/panel-layout';
import type { HomePage } from '../types';
import { panelUrls } from '../../../lib/urls';

const shortcuts = [
    {
        href: panelUrls.profile(),
        icon: UserRound,
        label: 'Meu perfil',
        description: 'Edite seu nome e e-mail de acesso.',
    },
    { href: panelUrls.security(), icon: ShieldCheck, label: 'Segurança', description: 'Troque a senha da sua conta.' },
];

const formatDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });

export default function Home({ account, flags: { compactDashboard: compact } }: HomePage) {
    return (
        <PanelLayout account={account} title="Visão geral">
            <Card
                className={
                    compact
                        ? 'border border-border p-4 shadow-none'
                        : 'relative isolate overflow-hidden border border-border p-6 shadow-none sm:p-9'
                }
            >
                {!compact && (
                    <LayersArt className="absolute top-1/2 right-1 hidden w-48 -translate-y-1/2 text-accent [mask-image:radial-gradient(closest-side,currentColor_65%,transparent)] sm:block" />
                )}
                <div className={compact ? 'min-w-0' : 'min-w-0 sm:mr-48'}>
                    <Typography.Heading level={2} className="ds-display" truncate title={account.name}>
                        Olá, {account.name.split(' ')[0]}!
                    </Typography.Heading>
                    <Typography.Paragraph size="sm" color="muted" className="mt-1" truncate title={account.email}>
                        {account.email}
                    </Typography.Paragraph>
                    <Typography.Paragraph
                        size="sm"
                        color="muted"
                        className={`${compact ? 'mt-2' : 'mt-8'} flex items-center gap-2`}
                    >
                        <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                        <span>
                            Cadastro em{' '}
                            <time dateTime={account.createdAt}>{formatDate.format(new Date(account.createdAt))}</time>
                        </span>
                    </Typography.Paragraph>
                </div>
            </Card>
            <Typography.Heading level={2} className={compact ? 'mt-4 mb-2' : 'mt-9 mb-4'}>
                Minha conta
            </Typography.Heading>
            <div className="grid gap-4 sm:grid-cols-2">
                {shortcuts.map(({ href, label, description, icon: Icon }) => (
                    <Card<'a'>
                        key={href}
                        render={({ ref, children, className }) => (
                            <Link ref={ref} className={className} prefetch href={href}>
                                {children}
                            </Link>
                        )}
                        className={`group min-w-0 border border-border shadow-none outline-offset-2 transition-colors hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none ${compact ? 'flex-row items-center justify-between gap-3 p-4' : 'gap-0 p-5 sm:p-6'}`}
                    >
                        <div className={compact ? 'contents' : 'mb-5 flex items-center justify-between'}>
                            <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                                <Icon aria-hidden="true" className="size-5" />
                            </span>
                            <ArrowUpRight
                                aria-hidden="true"
                                className="order-last size-5 shrink-0 text-muted group-hover:text-accent"
                            />
                        </div>
                        <Typography.Heading level={3} className="flex-1">
                            {label}
                        </Typography.Heading>
                        {!compact && (
                            <Typography.Paragraph size="sm" color="muted" className="mt-1">
                                {description}
                            </Typography.Paragraph>
                        )}
                    </Card>
                ))}
            </div>
        </PanelLayout>
    );
}
