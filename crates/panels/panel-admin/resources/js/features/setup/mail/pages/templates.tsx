import { StatusAlert } from '@/components/feedback/status-alert';
import { PageHeader } from '@/components/layouts/page-header';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { BackToMail } from '../components/back-to-mail';
import { MailPreview } from '../components/mail-preview';
import { TemplateList } from '../components/template-list';
import type { TemplatesProps } from '../types';

export default function Templates({ templates, selected, preview }: TemplatesProps) {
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
                        <div aria-live="polite" className="grid min-w-0 gap-1">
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
                        <MailPreview key={selected} html={preview.html} text={preview.text} template />
                    </Card>
                ) : (
                    <StatusAlert status="warning" title="Não foi possível renderizar este modelo">
                        Confira a sintaxe do modelo e os dados do arquivo .preview.json correspondente.
                    </StatusAlert>
                )}
            </div>
        </div>
    );
}
Templates.layout = [AdminLayout];
