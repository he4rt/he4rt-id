import { Link } from '@inertiajs/react';
import { Files, MailCheck, MailOpen, MousePointerClick, Send, Undo2 } from 'lucide-react';
import { MetricCard } from '@/components/data-display/metric-card';
import { StatusAlert } from '@/components/feedback/status-alert';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { MailDirectory } from '../components/mail-directory';
import type { MailDirectoryProps } from '../types';
import { mailUrls } from '../urls';

export default function Mail({ status, ...directory }: MailDirectoryProps) {
    const { totals } = directory;
    return (
        <div className="grid min-w-0 gap-6">
            <PageHeader
                title="E-mails"
                description="Histórico global da conta de e-mail. Cada indicador conta mensagens únicas em todo o período."
                actions={
                    <>
                        <Link prefetch href={mailUrls.templates()} className={buttonVariants({ variant: 'secondary' })}>
                            <Files aria-hidden="true" className="size-4" />
                            Modelos
                        </Link>
                        <Link prefetch href={mailUrls.test()} className={buttonVariants()}>
                            <Send className="size-4" aria-hidden="true" />
                            Enviar teste
                        </Link>
                    </>
                }
            />
            {status && <StatusAlert>{status}</StatusAlert>}
            <div className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-4">
                <MetricCard icon={MailCheck} title="Entregues" value={totals.delivered.toLocaleString('pt-BR')} />
                <MetricCard icon={MailOpen} title="Abertos" value={totals.opened.toLocaleString('pt-BR')} />
                <MetricCard
                    icon={MousePointerClick}
                    title="Com clique"
                    value={totals.clicked.toLocaleString('pt-BR')}
                />
                <MetricCard icon={Undo2} title="Devolvidos" value={totals.bounced.toLocaleString('pt-BR')} />
            </div>
            <MailDirectory {...directory} />
        </div>
    );
}
Mail.layout = [AdminLayout];
