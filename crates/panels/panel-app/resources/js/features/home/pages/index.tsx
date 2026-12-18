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
                    <h2 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl" title={account.name}>
                        Olá, {account.name.split(' ')[0]}!
                    </h2>
                    <p className="mt-1 truncate text-sm text-foreground/70" title={account.email}>
                        {account.email}
                    </p>
                    <p className={`${compact ? 'mt-2' : 'mt-8'} flex items-center gap-2 text-sm text-foreground/70`}>
                        <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                        <span>
                            Cadastro em{' '}
                            <time dateTime={account.createdAt}>{formatDate.format(new Date(account.createdAt))}</time>
                        </span>
                    </p>
                </div>
            </Card>
            <h2 className={`${compact ? 'mt-4 mb-2' : 'mt-9 mb-4'} text-lg font-semibold tracking-tight`}>
                Minha conta
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
                {shortcuts.map(({ href, label, description, icon: Icon }) => (
                    <Link
                        prefetch
                        key={href}
                        href={href}
                        className={`group rounded-2xl border border-border bg-surface transition-colors hover:border-accent/60 ${compact ? 'flex items-center justify-between gap-3 p-4' : 'p-5 sm:p-6'}`}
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
                        <h3 className="flex-1 font-semibold">{label}</h3>
                        {!compact && <p className="mt-1 text-sm text-foreground/70">{description}</p>}
                    </Link>
                ))}
            </div>
        </PanelLayout>
    );
}
