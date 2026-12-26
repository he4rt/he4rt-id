import { Link } from '@inertiajs/react';
import { ArrowRight, Search } from 'lucide-react';
import MiniSearch from 'minisearch';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { SearchField } from '@/components/ui/search-field';
import { Typography } from '@/components/ui/typography';
import { searchText } from '../../../../mdx';
import type { ArticlePage, PageInfo } from '../types';
import { articleUrl } from '../urls';

type Entry = PageInfo & { text: string };

function buildIndex(pages: PageInfo[], content: Record<string, string>) {
    const index = new MiniSearch<Entry>({
        idField: 'slug',
        fields: ['title', 'description', 'text', 'slug'],
        processTerm: (term) => term.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''),
        searchOptions: { prefix: true, boost: { title: 4, description: 2 } },
    });
    index.addAll(pages.map((page) => ({ ...page, text: content[page.slug] ?? '' })));
    return index;
}

export function SearchDialog({ navigation }: Pick<ArticlePage, 'navigation'>) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [index, setIndex] = useState<MiniSearch<Entry>>();
    const [failed, setFailed] = useState(false);
    const list = useRef<HTMLUListElement>(null);
    const field = useRef<HTMLInputElement>(null);
    const pages = navigation.flatMap((section) => section.pages);

    function toggle(value: boolean) {
        setOpen(value);
        setQuery('');
        if (value && !index) {
            setFailed(false);
            void searchText()
                .then((content) => setIndex(buildIndex(pages, content)))
                .catch(() => setFailed(true));
        }
    }

    useEffect(() => {
        function shortcut(event: KeyboardEvent) {
            if (!event.defaultPrevented && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                toggle(!open);
            }
        }
        document.addEventListener('keydown', shortcut);
        return () => document.removeEventListener('keydown', shortcut);
    });

    const term = query.trim();
    const matches =
        index && term
            ? index
                  .search(term)
                  .map(({ id }) => pages.find((page) => page.slug === id)!)
                  .slice(0, 10)
            : pages.slice(0, 4);
    function status() {
        if (failed) return 'Não foi possível carregar a busca. Feche e tente novamente.';
        if (!index) return 'Carregando a busca…';
        if (!term) return 'Primeiros passos';
        return matches.length ? 'Resultados' : 'Nenhum artigo encontrado. Tente outro termo.';
    }
    return (
        <>
            <Button
                aria-label="Buscar na documentação"
                aria-keyshortcuts="Control+K Meta+K"
                variant="ghost"
                onPress={() => toggle(true)}
                className="size-11 shrink-0 gap-2 px-0 text-muted sm:w-64 sm:justify-start sm:rounded-xl sm:border sm:border-border sm:bg-surface sm:px-3 lg:w-full lg:max-w-md"
            >
                <Search aria-hidden="true" className="size-4.5 shrink-0" />
                <span className="hidden truncate text-sm font-normal sm:inline">Buscar na documentação</span>
                <kbd
                    aria-hidden="true"
                    className="ms-auto hidden rounded-md border border-border bg-background px-2 py-0.5 text-xs lg:block"
                >
                    Ctrl K
                </kbd>
            </Button>
            <Modal.Backdrop isOpen={open} onOpenChange={toggle}>
                <Modal.Container placement="top">
                    <Modal.Dialog className="max-h-[min(36rem,85dvh)] w-full max-w-xl gap-4">
                        <Modal.CloseTrigger aria-label="Fechar busca" className="size-11" />
                        <Modal.Header className="shrink-0 pe-12">
                            <Modal.Heading>Buscar na documentação</Modal.Heading>
                        </Modal.Header>
                        <SearchField
                            aria-label="Buscar artigos"
                            autoFocus
                            value={query}
                            onChange={setQuery}
                            onSubmit={() => list.current?.querySelector('a')?.click()}
                            onKeyDown={(event) => {
                                if (event.key === 'ArrowDown') {
                                    event.preventDefault();
                                    list.current?.querySelector('a')?.focus();
                                }
                            }}
                        >
                            <SearchField.Group className="min-h-12">
                                <SearchField.SearchIcon />
                                <SearchField.Input
                                    className="text-base"
                                    ref={field}
                                    placeholder="Palavra ou endpoint"
                                />
                                <SearchField.ClearButton aria-label="Limpar busca" />
                            </SearchField.Group>
                        </SearchField>
                        <Modal.Body className="min-h-0 overflow-y-auto px-1">
                            <Typography.Paragraph role="status" size="sm" color="muted" className="px-2 py-1">
                                {status()}
                            </Typography.Paragraph>
                            <ul ref={list}>
                                {index &&
                                    matches.map((page, position) => (
                                        <li key={page.slug}>
                                            <Link
                                                href={articleUrl(page.slug)}
                                                prefetch
                                                onClick={() => toggle(false)}
                                                onKeyDown={(event) => {
                                                    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                                                    event.preventDefault();
                                                    const next = position + (event.key === 'ArrowUp' ? -1 : 1);
                                                    if (next < 0) field.current?.focus();
                                                    else list.current?.querySelectorAll('a')[next]?.focus();
                                                }}
                                                className="flex min-h-11 items-center gap-2 rounded-xl p-3 hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-focus"
                                            >
                                                <span className="min-w-0 grow">
                                                    <span className="block text-sm font-semibold">{page.title}</span>
                                                    <span className="mt-1 block text-sm text-muted">
                                                        {page.description}
                                                    </span>
                                                </span>
                                                <ArrowRight
                                                    className="size-4 shrink-0 text-accent"
                                                    aria-hidden="true"
                                                />
                                            </Link>
                                        </li>
                                    ))}
                            </ul>
                        </Modal.Body>
                    </Modal.Dialog>
                </Modal.Container>
            </Modal.Backdrop>
        </>
    );
}
