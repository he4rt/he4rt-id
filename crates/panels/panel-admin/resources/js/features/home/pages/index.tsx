import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { Link } from '@inertiajs/react';
import { ArrowUpRight, Flag, Users } from 'lucide-react';
import { MetricCard } from '@/components/data-display/metric-card';
import { PageHeader } from '@/components/layouts/page-header';
import { AdminLayout } from '../../../layouts/admin-layout';
import { adminUrls } from '../../../lib/urls';
import type { HomeProps } from '../types';

export default function Home({ accounts }: HomeProps) {
    return (
        <>
            <PageHeader
                title="Visão geral"
                description="Acompanhe as contas e gerencie o acesso aos recursos da aplicação."
            />
            <div className="mt-7 grid gap-4 md:grid-cols-2">
                <MetricCard title="Contas cadastradas" value={accounts.toLocaleString('pt-BR')} icon={Users} />
                <Card<'a'>
                    render={({ ref, children, className }) => (
                        <Link ref={ref} className={className} prefetch href={adminUrls.featureFlags()}>
                            {children}
                        </Link>
                    )}
                    className="ds-panel-padding group min-w-0 flex-row items-start gap-3 border border-border shadow-none outline-offset-2 transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-focus motion-reduce:transition-none"
                >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                        <Flag aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <Typography.Heading level={2} className="group-hover:text-accent">
                            Gerenciar feature flags
                        </Typography.Heading>
                        <Typography.Paragraph size="sm" color="muted" className="mt-1">
                            Ative recursos por conta ou para todos e consulte o histórico de alterações.
                        </Typography.Paragraph>
                    </div>
                    <ArrowUpRight aria-hidden="true" className="size-5 shrink-0 text-muted group-hover:text-accent" />
                </Card>
            </div>
        </>
    );
}

Home.layout = [AdminLayout];
