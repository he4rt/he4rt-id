import DOMPurify from 'dompurify';
import { Tabs } from '@/components/ui/tabs';
import { Typography } from '@/components/ui/typography';
import type { Body, TemplatePreview } from '../types';
import { TemplateVariables } from './template-variables';

function Preview({ html, template }: { html: string; template: boolean }) {
    const safe = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
            ...(template ? ['style', 'a', 'body', 'head', 'html'] : []),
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
        WHOLE_DOCUMENT: template,
        ALLOWED_ATTR: [
            'colspan',
            'rowspan',
            'dir',
            'lang',
            ...(template
                ? ['style', 'class', 'width', 'height', 'cellpadding', 'cellspacing', 'align', 'valign', 'bgcolor']
                : []),
        ],
        ALLOW_DATA_ATTR: false,
    });
    const policy = "default-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'";
    const fallback = template
        ? ''
        : '<meta name="color-scheme" content="light dark"><style>body{font:1rem/1.5 system-ui;overflow-wrap:anywhere;margin:1rem}pre{white-space:pre-wrap}table{max-width:100%}</style>';
    return (
        <iframe
            title="Prévia segura do e-mail"
            sandbox=""
            referrerPolicy="no-referrer"
            className={`w-full rounded-lg border border-border ${template ? 'h-[32rem]' : 'h-80'}`}
            srcDoc={`<!doctype html><meta http-equiv="Content-Security-Policy" content="${policy}">${fallback}${safe}`}
        />
    );
}

export function MailPreview({ content }: { content: Body | TemplatePreview }) {
    const { html, text } = content;
    const template = 'variables' in content ? content : null;
    if (!html && !template) {
        return (
            <Typography.Paragraph className="max-h-96 overflow-auto whitespace-pre-wrap wrap-anywhere">
                {text || 'Mensagem sem corpo.'}
            </Typography.Paragraph>
        );
    }
    return (
        <Tabs className="min-w-0">
            <Tabs.ListContainer>
                <Tabs.List aria-label="Conteúdo do e-mail">
                    <Tabs.Tab id="preview" className="min-h-11 px-2 sm:px-3">
                        Prévia
                        <Tabs.Indicator />
                    </Tabs.Tab>
                    {template && (
                        <Tabs.Tab id="variables" className="min-h-11 px-2 sm:px-3">
                            Variáveis
                            <Tabs.Indicator />
                        </Tabs.Tab>
                    )}
                    {text && html && (
                        <Tabs.Tab id="text" className="min-h-11 px-2 sm:px-3">
                            Texto
                            <Tabs.Indicator />
                        </Tabs.Tab>
                    )}
                    {html && (
                        <Tabs.Tab id="html" className="min-h-11 px-2 sm:px-3">
                            HTML
                            <Tabs.Indicator />
                        </Tabs.Tab>
                    )}
                </Tabs.List>
            </Tabs.ListContainer>
            <Tabs.Panel id="preview" className="grid gap-2 pt-3">
                {html ? (
                    <>
                        <Typography.Paragraph size="sm" color="muted">
                            Imagens externas e links estão desativados.
                        </Typography.Paragraph>
                        <Preview html={html} template={!!template} />
                    </>
                ) : (
                    <Typography.Paragraph className="whitespace-pre-wrap wrap-anywhere">
                        {text || 'Mensagem sem corpo.'}
                    </Typography.Paragraph>
                )}
            </Tabs.Panel>
            {template && (
                <Tabs.Panel id="variables" className="min-w-0 pt-3">
                    <TemplateVariables preview={template} />
                </Tabs.Panel>
            )}
            {text && html && (
                <Tabs.Panel id="text" className="pt-3">
                    <Typography.Paragraph className="max-h-96 overflow-auto whitespace-pre-wrap wrap-anywhere">
                        {text}
                    </Typography.Paragraph>
                </Tabs.Panel>
            )}
            {html && (
                <Tabs.Panel id="html" className="min-w-0 pt-3">
                    <Typography.Code className="block max-h-96 overflow-auto whitespace-pre-wrap wrap-anywhere">
                        {html}
                    </Typography.Code>
                </Tabs.Panel>
            )}
        </Tabs>
    );
}
