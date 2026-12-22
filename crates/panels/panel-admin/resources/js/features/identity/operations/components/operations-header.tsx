import { Link } from '@inertiajs/react';
import { AppWindow, ArrowUpRight, Ban, Inbox, Users } from 'lucide-react';
import { PageHeader } from '@/components/layouts/page-header';
import { Typography } from '@/components/ui/typography';
import type { OperationsPage } from '../types';
import { urls } from '../urls';

const pages = {
    accounts: { title: 'Contas', description: 'Consulte os acessos e gerencie a situação das contas do He4rt ID.' },
    clients: { title: 'Aplicações', description: 'Confira os cadastros e os endereços de retorno de cada aplicação.' },
    pending: {
        title: 'Em análise',
        description: 'Verifique o publicador e o domínio de retorno antes de aprovar cada aplicação.',
    },
    activity: { title: 'Acessos', description: 'Acompanhe os logins e as autorizações de cada conta.' },
    audit: { title: 'Auditoria', description: 'Confira quem fez cada alteração e quando ela aconteceu.' },
    keys: { title: 'Chaves', description: 'Consulte a chave usada pelo He4rt ID para assinar tokens.' },
};

const counters = [
    { href: urls.section('accounts'), key: 'accounts', label: 'Contas', icon: Users, tone: 'bg-accent/15 text-accent' },
    {
        href: urls.section('accounts', '', 1, 'suspended'),
        key: 'suspended',
        label: 'Suspensas',
        icon: Ban,
        tone: 'bg-danger/10 text-danger',
    },
    {
        href: urls.section('clients', '', 1, 'active'),
        key: 'active',
        label: 'Apps ativos',
        icon: AppWindow,
        tone: 'bg-success/10 text-success',
    },
    {
        href: urls.section('clients', '', 1, 'pending'),
        key: 'pending',
        label: 'Em análise',
        icon: Inbox,
        tone: 'bg-warning/10 text-warning',
    },
] as const;

export function OperationsHeader({ summary, section }: Pick<OperationsPage, 'summary' | 'section'>) {
    const queue = section.value === 'clients' && section.data.state === 'pending';
    return (
        <>
            <PageHeader {...pages[queue ? 'pending' : section.value]} />
            {(section.value === 'accounts' || section.value === 'clients') && (
                <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-4">
                    {counters.map(({ key, label, icon: Icon, href, tone }) => (
                        <Link
                            key={key}
                            href={href}
                            prefetch
                            className="group relative flex min-w-0 items-center gap-2 rounded-2xl border border-border bg-surface p-3 hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-safe:transition-colors sm:p-4 xl:gap-4 xl:p-5"
                            aria-label={'Abrir ' + label + ' (' + summary[key] + ')'}
                        >
                            <span className={`grid size-8 shrink-0 place-items-center rounded-xl xl:size-11 ${tone}`}>
                                <Icon className="size-4 xl:size-5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <Typography.Paragraph size="sm" color="muted" className="max-xl:text-xs">
                                    {label}
                                </Typography.Paragraph>
                                <Typography.Paragraph
                                    weight="semibold"
                                    className="mt-1 truncate text-2xl tracking-tight tabular-nums"
                                    title={String(summary[key])}
                                >
                                    {summary[key].toLocaleString('pt-BR')}
                                </Typography.Paragraph>
                            </div>
                            <ArrowUpRight
                                aria-hidden="true"
                                className="absolute end-3 top-3 hidden size-4 xl:block text-muted/70 group-hover:text-accent"
                            />
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
}
