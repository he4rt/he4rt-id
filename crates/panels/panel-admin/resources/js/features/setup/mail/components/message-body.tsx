import DOMPurify from 'dompurify';
import { Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Link } from '@/components/ui/link';
import { Tabs } from '@/components/ui/tabs';
import { Typography } from '@/components/ui/typography';
import type { Body } from '../types';
import { mailUrls } from '../urls';

function Preview({ html }: { html: string }) {
    const safe = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
            'div',
            'p',
            'span',
            'br',
            'ul',
            'li',
            'ol',
            'b',
            'strong',
            'em',
            'i',
            'blockquote',
            'pre',
            'code',
            'hr',
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'table',
            'thead',
            'tbody',
            'tfoot',
            'tr',
            'td',
            'th',
        ],
        ALLOWED_ATTR: ['colspan', 'rowspan', 'dir', 'lang'],
        ALLOW_DATA_ATTR: false,
    });
    const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'";
    return (
        <iframe
            title="Prévia segura do e-mail"
            sandbox=""
            referrerPolicy="no-referrer"
            className="h-80 w-full rounded-lg border border-border"
            srcDoc={`<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="color-scheme" content="light dark"><style>body{font:1rem/1.5 system-ui;overflow-wrap:anywhere;margin:1rem}pre{white-space:pre-wrap}table{max-width:100%}</style>${safe}`}
        />
    );
}

export function MessageBody({ content, id, canFetch }: { content: Body; id: number; canFetch: boolean }) {
    const { text, html, attachments } = content;
    return (
        <Card className="ds-panel-padding min-w-0 gap-4 border border-border shadow-none">
            <Typography.Heading level={2}>Conteúdo</Typography.Heading>
            {html ? (
                <Tabs className="min-w-0">
                    <Tabs.ListContainer>
                        <Tabs.List aria-label="Formato do e-mail">
                            <Tabs.Tab id="preview">
                                Prévia
                                <Tabs.Indicator />
                            </Tabs.Tab>
                            {text && (
                                <Tabs.Tab id="text">
                                    Texto
                                    <Tabs.Indicator />
                                </Tabs.Tab>
                            )}
                            <Tabs.Tab id="html">
                                HTML
                                <Tabs.Indicator />
                            </Tabs.Tab>
                        </Tabs.List>
                    </Tabs.ListContainer>
                    <Tabs.Panel id="preview" className="grid gap-2 pt-3">
                        <Typography.Paragraph size="sm" color="muted">
                            Imagens, estilos externos e links estão desativados.
                        </Typography.Paragraph>
                        <Preview html={html} />
                    </Tabs.Panel>
                    {text && (
                        <Tabs.Panel id="text" className="pt-3">
                            <Typography.Paragraph className="max-h-96 overflow-auto whitespace-pre-wrap wrap-anywhere">
                                {text}
                            </Typography.Paragraph>
                        </Tabs.Panel>
                    )}
                    <Tabs.Panel id="html" className="min-w-0 pt-3">
                        <Typography.Code className="block max-h-96 overflow-auto whitespace-pre-wrap wrap-anywhere">
                            {html}
                        </Typography.Code>
                    </Tabs.Panel>
                </Tabs>
            ) : (
                <Typography.Paragraph className="max-h-96 overflow-auto whitespace-pre-wrap wrap-anywhere">
                    {text || 'Mensagem sem corpo.'}
                </Typography.Paragraph>
            )}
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
