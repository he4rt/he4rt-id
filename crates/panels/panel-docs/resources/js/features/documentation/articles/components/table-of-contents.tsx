import { Bot, ChevronDown, FileText, List } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import type { Heading } from '../types';
import { agentIndexUrl, fullTextUrl, sectionForHash } from '../urls';

function useCurrentHeading(headings: Heading[]) {
    const [active, setActive] = useState(headings[0]?.id);

    useEffect(() => {
        const article = document.querySelector('article');
        if (!article || !headings.length) return;
        function update() {
            const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            // Near the end, several anchors can share the same scroll position.
            const target = sectionForHash(headings, window.location.hash);
            if (atEnd && target && (document.getElementById(target.id)?.getBoundingClientRect().top ?? 0) >= 110) {
                setActive(target.id);
                return;
            }
            const current = headings.findLast(({ id }) => {
                const heading = document.getElementById(id);
                return heading && heading.getBoundingClientRect().top <= 125;
            });
            setActive(atEnd && window.scrollY > 0 ? headings[headings.length - 1].id : (current?.id ?? headings[0].id));
        }
        // On a direct link, the browser may try the fragment before the MDX chunk arrives.
        const observer = new MutationObserver(align);
        function align() {
            if (!document.getElementById(headings[0].id)) return;
            observer.disconnect();
            const target = sectionForHash(headings, window.location.hash);
            if (target) document.getElementById(target.id)?.scrollIntoView();
            update();
        }
        observer.observe(article, { childList: true, subtree: true });
        align();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        // Run after Inertia’s deferred scroll, which looks up the encoded fragment literally.
        let alignment: number;
        function changeSection() {
            window.clearTimeout(alignment);
            if (window.location.hash.includes('%')) alignment = window.setTimeout(align);
            else update();
        }
        window.addEventListener('hashchange', changeSection);
        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
            window.clearTimeout(alignment);
            window.removeEventListener('hashchange', changeSection);
        };
    }, [headings]);

    return active;
}

export function TableOfContents({ headings }: { headings: Heading[] }) {
    const active = useCurrentHeading(headings);
    return (
        <aside className="sticky top-28 hidden max-h-[calc(100dvh-8rem)] space-y-6 overflow-y-auto overscroll-contain pb-6 xl:block">
            {!!headings.length && (
                <nav aria-label="Nesta página">
                    <Typography.Paragraph size="sm" weight="semibold" className="mb-3 flex items-center gap-2">
                        <List aria-hidden="true" className="size-4 text-muted" /> Nesta página
                    </Typography.Paragraph>
                    <ul className="ms-2 border-s border-border">
                        {headings.map(({ id, title, level }) => (
                            <li key={id}>
                                <Link
                                    href={'#' + id}
                                    aria-current={id === active ? 'location' : undefined}
                                    className={`-ms-px flex min-h-11 items-center rounded-none border-s-2 border-transparent py-2 pe-1 text-sm text-muted no-underline hover:text-foreground hover:no-underline aria-[current=location]:border-accent aria-[current=location]:font-medium aria-[current=location]:text-accent ${level === 3 ? 'ps-7' : 'ps-4'}`}
                                >
                                    <span className="line-clamp-2 wrap-anywhere" title={title}>
                                        {title}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}
            <nav aria-label="Para agentes" className="grid border-t border-border pt-5">
                <Typography.Paragraph weight="semibold" size="sm" className="mb-2 flex items-center gap-2">
                    <Bot aria-hidden="true" className="size-4 text-accent" /> Para agentes
                </Typography.Paragraph>
                <Link href={agentIndexUrl()} className="min-h-11 gap-2 text-sm text-muted hover:text-accent">
                    <FileText className="size-4" aria-hidden="true" /> llms.txt
                </Link>
                <Link href={fullTextUrl()} className="min-h-11 gap-2 text-sm text-muted hover:text-accent">
                    <FileText className="size-4" aria-hidden="true" /> llms-full.txt
                </Link>
            </nav>
        </aside>
    );
}

export function ContentsDropdown({ headings }: { headings: Heading[] }) {
    if (!headings.length) return null;
    return (
        <Dropdown>
            <Button
                variant="ghost"
                className="min-h-11 min-w-11 gap-1.5 rounded-xl px-3 text-sm text-muted xl:hidden"
                aria-label="Nesta página"
            >
                <List aria-hidden="true" className="size-4 min-[380px]:max-sm:hidden" />
                <span className="max-[380px]:sr-only">Nesta página</span>
                <ChevronDown aria-hidden="true" className="size-3.5" />
            </Button>
            <Dropdown.Popover
                placement="bottom start"
                className="max-h-[60dvh] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto"
            >
                <Dropdown.Menu aria-label="Nesta página">
                    {headings.map(({ id, title, level }) => (
                        <Dropdown.Item
                            key={id}
                            id={`toc-${id}`}
                            href={'#' + id}
                            textValue={title}
                            className={`min-h-11 ${level === 3 ? 'ps-6' : ''}`}
                        >
                            <span className="wrap-anywhere">{title}</span>
                        </Dropdown.Item>
                    ))}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown>
    );
}
