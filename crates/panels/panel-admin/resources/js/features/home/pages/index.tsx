import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, Flag, Users, UsersRound } from 'lucide-react';
import { MetricCard } from '@/components/data-display/metric-card';
import { PageHeader } from '@/components/layouts/page-header';
import { AdminLayout } from '../../../layouts/admin-layout';
import { adminUrls } from '../../../lib/urls';
import type { HomeProps } from '../types';

const shortcuts = [
    {
        title: 'Gerenciar equipes',
        description: 'Cadastre equipes, organize os membros e transfira a propriedade.',
        href: adminUrls.teams(),
        icon: UsersRound,
    },
    {
        title: 'Gerenciar feature flags',
        description: 'Ative recursos por conta, por equipe ou para todos e consulte o histórico de alterações.',
        href: adminUrls.featureFlags(),
        icon: Flag,
    },
];

export default function Home({ accounts }: HomeProps) {
    return (
        <>
            <PageHeader
                title="Visão geral"
                description="Acompanhe as contas e gerencie o acesso aos recursos da aplicação."
            />
            <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                <MetricCard
                    title="Contas cadastradas"
                    value={accounts.toLocaleString('pt-BR')}
                    icon={Users}
                    className="md:col-span-2 xl:col-span-1"
                />
                {shortcuts.map(({ title, description, href, icon: Icon }) => (
                    <Card<'a'>
                        key={href}
                        render={({ ref, children, className }) => (
                            <Link ref={ref} className={className} prefetch href={href}>
                                {children}
                            </Link>
                        )}
                        className="ds-panel-padding group min-w-0 flex-row items-start gap-3 border border-border shadow-none outline-offset-2 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
                    >
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                            <Icon aria-hidden="true" className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                            <Typography.Heading level={2} className="group-hover:text-accent">
                                {title}
                            </Typography.Heading>
                            <Typography.Paragraph size="sm" color="muted" className="mt-1">
                                {description}
                            </Typography.Paragraph>
                        </div>
                        <ArrowUpRight
                            aria-hidden="true"
                            className="size-5 shrink-0 text-muted group-hover:text-accent"
                        />
                    </Card>
                ))}
            </div>
        </>
    );
}

Home.layout = [AdminLayout];
