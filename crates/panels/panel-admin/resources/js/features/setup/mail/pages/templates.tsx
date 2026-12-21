import { StatusAlert } from '@/components/feedback/status-alert';
import { PageHeader } from '@/components/layouts/page-header';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { BackToMail } from '../components/back-to-mail';
import { MailPreview } from '../components/mail-preview';
import { TemplateList } from '../components/template-list';
import { TemplateTest } from '../components/template-test';
import type { TemplatesProps } from '../types';

export default function Templates({
    templates,
    selected,
    preview,
    unresolved,
    recipient,
    mailer,
    status,
}: TemplatesProps) {
    return (
        <div className="grid min-w-0 gap-6">
            <PageHeader
                title="Modelos de e-mail"
                description="Confira o conteúdo com dados de exemplo. Abrir um modelo não envia e-mails."
                actions={<BackToMail />}
            />
            <div className="grid min-w-0 items-start gap-4 md:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
                <TemplateList templates={templates} selected={selected} />
                {preview ? (
                    <Card className="ds-panel-padding min-w-0 gap-4 border border-border shadow-none">
                        <div className="flex min-w-0 flex-wrap items-start gap-3">
                            <div aria-live="polite" className="grid min-w-0 flex-1 basis-60 gap-1">
                                <Typography.Paragraph size="xs" color="muted" className="wrap-anywhere">
                                    {selected}
                                </Typography.Paragraph>
                                <Typography.Heading level={2} className="wrap-anywhere">
                                    {preview.subject}
                                </Typography.Heading>
                                <Typography.Paragraph size="sm" color="muted" className="wrap-anywhere">
                                    De {preview.sender}
                                </Typography.Paragraph>
                            </div>
                            <TemplateTest
                                key={selected}
                                selected={selected}
                                subject={preview.subject}
                                recipient={recipient}
                                mailer={mailer}
                            />
                        </div>
                        {status && <StatusAlert>{status}</StatusAlert>}
                        <MailPreview content={preview} />
                    </Card>
                ) : (
                    <div className="grid min-w-0 gap-3">
                        <StatusAlert status="warning" title="Não foi possível renderizar este modelo">
                            Confira a sintaxe do modelo e os dados do arquivo .preview.json correspondente.
                        </StatusAlert>
                        {unresolved.length > 0 && (
                            <Card className="ds-panel-padding min-w-0 gap-2 border border-border shadow-none">
                                <Typography.Heading level={2}>Variáveis detectadas no arquivo</Typography.Heading>
                                <Typography.Code className="whitespace-normal wrap-anywhere">
                                    {unresolved.join(', ')}
                                </Typography.Code>
                            </Card>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
Templates.layout = [AdminLayout];
