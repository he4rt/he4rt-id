import { Link } from '@inertiajs/react';
import {
    Activity,
    AppWindow,
    ArrowUpRight,
    Ban,
    CalendarClock,
    History,
    KeyRound,
    ShieldCheck,
    Users,
} from 'lucide-react';
import { Link as NativeLink } from '@/components/ui/link';
import { MetricCard } from '@/components/data-display/metric-card';
import { PageHeader } from '@/components/layouts/page-header';
import { Typography } from '@/components/ui/typography';
import type { Summary, Section } from '../types';
import { urls } from '../urls';

const navigation = [
    { key: 'accounts', label: 'Contas', icon: Users },
    { key: 'clients', label: 'Aplicações', icon: AppWindow },
    { key: 'activity', label: 'Acessos', icon: Activity },
    { key: 'audit', label: 'Auditoria', icon: History },
    { key: 'keys', label: 'Chaves', icon: KeyRound },
] as const;

const counters = [
    { href: urls.section('accounts', '', 1, 'all'), key: 'accounts', label: 'Contas', icon: Users },
    { href: urls.section('accounts', '', 1, 'suspended'), key: 'suspended', label: 'Suspensas', icon: Ban },
    { href: urls.section('clients', '', 1, 'active'), key: 'active', label: 'Apps ativos', icon: ShieldCheck },
    { href: urls.section('clients', '', 1, 'pending'), key: 'pending', label: 'Em análise', icon: CalendarClock },
] as const;

export function OperationsHeader({
    summary,
    operator,
    current,
}: {
    summary: Summary;
    operator: string;
    current: Section['value'];
}) {
    return (
        <>
            <header className="flex items-center justify-between gap-3 border-b border-border py-5">
                <div className="flex items-center gap-2 font-semibold tracking-tight">
                    <svg aria-hidden="true" viewBox="0 0 32 28" className="h-6 w-7 fill-accent">
                        <path d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z" />
                    </svg>
                    <span>
                        He4rt <span className="text-accent">Admin</span>
                    </span>
                </div>
                <div className="flex min-w-0 items-center gap-5">
                    <Typography.Paragraph
                        title={operator}
                        truncate
                        size="sm"
                        color="muted"
                        className="hidden max-w-60 sm:block"
                    >
                        {operator}
                    </Typography.Paragraph>
                    <NativeLink
                        href={urls.account()}
                        className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm text-foreground"
                    >
                        Minha conta <ArrowUpRight aria-hidden="true" className="size-4 text-muted" />
                    </NativeLink>
                </div>
            </header>
            <PageHeader
                className="my-8 sm:my-10"
                title="Central de identidade"
                description="Gerencie o acesso ao He4rt ID. Cada aplicação define as permissões das suas contas."
            />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {counters.map(({ key, label, icon, href }) => (
                    <Link
                        key={key}
                        href={href}
                        prefetch
                        className="min-w-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        aria-label={'Abrir ' + label + ' (' + summary[key] + ')'}
                    >
                        <MetricCard
                            className="h-full motion-safe:transition-colors hover:border-accent"
                            title={label}
                            icon={icon}
                            value={summary[key].toLocaleString('pt-BR')}
                        />
                    </Link>
                ))}
            </div>
            <nav
                aria-label="Administração de identidade"
                className="my-6 flex flex-wrap gap-1 border-b border-border pb-4 sm:my-8"
            >
                {navigation.map(({ key, label, icon: Icon }) => (
                    <Link
                        key={key}
                        href={urls.section(key)}
                        prefetch
                        aria-current={key === current ? 'page' : undefined}
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-[current=page]:bg-accent/15 aria-[current=page]:text-accent"
                    >
                        <Icon aria-hidden="true" className="size-4" />
                        {label}
                    </Link>
                ))}
            </nav>
        </>
    );
}
