import { usePage } from '@inertiajs/react';
import {
    Activity,
    AppWindow,
    ArrowUpRight,
    ChevronRight,
    History,
    Inbox,
    KeyRound,
    ShieldCheck,
    Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { PanelSidebar } from '@/components/navigation/panel-sidebar';
import { Link as NativeLink } from '@/components/ui/link';
import type { OperationsPage } from '../types';
import { urls } from '../urls';
import { NightSky } from './night-sky';

export function OperationsLayout({ children }: { children: ReactNode }) {
    const { operator, section, summary } = usePage<OperationsPage>().props;
    const queue = section.value === 'clients' && section.data.state === 'pending';
    const review = urls.section('clients', { state: 'pending' });
    const current = queue ? review : urls.section(section.value);
    const items = [
        { group: 'Gestão', label: 'Contas', href: urls.section('accounts'), icon: Users },
        { group: 'Gestão', label: 'Aplicações', href: urls.section('clients'), icon: AppWindow },
        { group: 'Gestão', label: 'Em análise', href: review, icon: Inbox, count: summary.pending },
        { group: 'Segurança', label: 'Histórico de acessos', href: urls.section('activity'), icon: Activity },
        { group: 'Segurança', label: 'Auditoria', href: urls.section('audit'), icon: History },
        { group: 'Segurança', label: 'Chaves', href: urls.section('keys'), icon: KeyRound },
    ];

    return (
        <div className="min-h-dvh lg:flex">
            <PanelSidebar
                name="He4rt ID"
                label="Administração"
                mark={
                    <svg aria-hidden="true" viewBox="0 0 32 28" className="h-7 w-8 fill-current">
                        <path d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z" />
                    </svg>
                }
                illustration={<NightSky />}
                current={current}
                items={items}
                footer={{ label: 'Minha conta', href: urls.account(), icon: ArrowUpRight, native: true }}
            />
            <div className="min-w-0 flex-1">
                <header className="hidden h-18 items-center justify-between gap-6 border-b border-border px-6 text-sm lg:flex xl:px-10">
                    <div className="flex items-center gap-3 text-muted">
                        <ShieldCheck aria-hidden="true" className="size-5 text-accent" />
                        Central de identidade
                        <ChevronRight aria-hidden="true" className="size-4" />
                        <span className="font-medium text-foreground">
                            {items.find((item) => item.href === current)?.label}
                        </span>
                    </div>
                    <NativeLink
                        href={urls.account()}
                        className="flex min-h-11 min-w-0 max-w-64 items-center gap-3 text-sm font-medium text-foreground"
                    >
                        <span
                            className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-accent"
                            aria-hidden="true"
                        >
                            {Array.from(operator)[0]?.toUpperCase()}
                        </span>
                        <span className="truncate" title={operator}>
                            {operator}
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
                    </NativeLink>
                </header>
                <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8 xl:px-10">
                    {children}
                </main>
            </div>
        </div>
    );
}
