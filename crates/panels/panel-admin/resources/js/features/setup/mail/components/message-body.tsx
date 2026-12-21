import { MailPreview } from './mail-preview';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import type { Body } from '../types';
import { mailUrls } from '../urls';

export function MessageBody({ content, id, canFetch }: { content: Body; id: number; canFetch: boolean }) {
    const { text, html, attachments } = content;
    return (
        <Card className="ds-panel-padding min-w-0 gap-4 border border-border shadow-none">
            <Typography.Heading level={2}>Conteúdo</Typography.Heading>
            <MailPreview text={text} html={html} />
            {attachments.length > 0 && (
                <section className="grid min-w-0 gap-2">
                    <Typography.Heading level={3}>Anexos</Typography.Heading>
                    {!canFetch && (
                        <Typography.Paragraph size="sm" color="muted">
                            Conecte o provedor para baixar os arquivos.
                        </Typography.Paragraph>
                    )}
                    {attachments.map((file) => (
                        <Link
                            key={file.id}
                            isDisabled={!canFetch}
                            href={canFetch ? mailUrls.attachment(id, file.id) : undefined}
                            rel="noreferrer"
                            target="_blank"
                            className="flex min-h-11 w-full min-w-0 items-center gap-2"
                        >
                            <Download aria-hidden="true" className="size-4 shrink-0" />
                            <Typography.Paragraph size="sm" truncate title={file.filename}>
                                {file.filename}
                            </Typography.Paragraph>
                            <Typography.Paragraph size="xs" color="muted" className="shrink-0">
                                {Math.ceil(file.size / 1024).toLocaleString('pt-BR')} KB
                            </Typography.Paragraph>
                        </Link>
                    ))}
                </section>
            )}
        </Card>
    );
}
