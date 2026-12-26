import { Check, ChevronDown, Copy, Download, FileText, Link2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Dropdown } from '@/components/ui/dropdown';
import type { ArticlePage } from '../types';
import { articleUrl, markdownUrl } from '../urls';

export function ArticleActions({ slug, markdown }: Pick<ArticlePage, 'slug' | 'markdown'>) {
    const [message, setMessage] = useState('');
    useEffect(() => {
        if (!message) return;
        const timeout = setTimeout(() => setMessage(''), 2400);
        return () => clearTimeout(timeout);
    }, [message]);

    async function copy(content: string, success: string) {
        try {
            await navigator.clipboard.writeText(content);
            setMessage(success);
        } catch {
            setMessage('Não foi possível copiar. Abra o Markdown para copiar manualmente.');
        }
    }
    const url = markdownUrl(slug);
    const Icon = message.endsWith('copiado') ? Check : Copy;
    return (
        <div className="relative inline-flex shrink-0">
            <ButtonGroup aria-label="Ações do artigo" className="rounded-xl border border-border bg-surface">
                <Button
                    variant="ghost"
                    className="min-h-11 gap-2 rounded-s-[inherit] border-e border-border px-3 text-sm text-foreground"
                    onPress={() => copy(markdown, 'Markdown copiado')}
                >
                    <Icon aria-hidden="true" className="size-4 text-accent" />
                    Copiar Markdown
                </Button>
                <Dropdown>
                    <Button
                        variant="ghost"
                        isIconOnly
                        className="size-11 rounded-e-[inherit] text-muted"
                        aria-label="Mais opções"
                    >
                        <ChevronDown aria-hidden="true" className="size-4" />
                    </Button>
                    <Dropdown.Popover
                        placement="bottom end"
                        className="max-h-[min(16rem,65dvh)] w-52 max-w-[calc(100vw-2rem)] overflow-auto"
                    >
                        <Dropdown.Menu aria-label="Ações do artigo">
                            <Dropdown.Item
                                id="link"
                                textValue="Copiar link"
                                className="min-h-11 gap-2"
                                onAction={() =>
                                    copy(new URL(articleUrl(slug), window.location.origin).href, 'Link copiado')
                                }
                            >
                                <Link2 className="size-4" aria-hidden="true" /> Copiar link
                            </Dropdown.Item>
                            <Dropdown.Item
                                id="open"
                                href={url}
                                target="_blank"
                                rel="noopener"
                                textValue="Abrir Markdown"
                                className="min-h-11 gap-2"
                            >
                                <FileText className="size-4" aria-hidden="true" /> Abrir Markdown
                            </Dropdown.Item>
                            <Dropdown.Item
                                id="download"
                                href={url}
                                download={`${slug.split('/').pop()}.md`}
                                textValue="Baixar .md"
                                className="min-h-11 gap-2"
                            >
                                <Download className="size-4" aria-hidden="true" /> Baixar .md
                            </Dropdown.Item>
                        </Dropdown.Menu>
                    </Dropdown.Popover>
                </Dropdown>
            </ButtonGroup>
            <span
                role="status"
                className="pointer-events-none absolute end-0 top-full z-10 mt-2 w-max max-w-56 rounded-lg bg-surface text-sm shadow-md empty:hidden"
            >
                {message && <span className="block rounded-lg border border-border px-3 py-2">{message}</span>}
            </span>
        </div>
    );
}
