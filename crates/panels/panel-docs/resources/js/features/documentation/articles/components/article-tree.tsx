import { Link } from '@inertiajs/react';
import { ArrowUpRight, BookOpen, Braces, ChevronDown, CircleHelp, Fingerprint, Menu, Rocket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { Link as NativeLink } from '@/components/ui/link';
import type { NavigationProps } from '../types';
import { articleUrl, applicationsUrl } from '../urls';

const icons = [Rocket, Fingerprint, Braces, CircleHelp];

export function ArticleTree({ navigation, slug, onVisit }: NavigationProps & { onVisit?: () => void }) {
    const [collapsed, setCollapsed] = useState<string[]>([]);
    const tree = useRef<HTMLElement>(null);

    useEffect(() => {
        const menu = tree.current;
        const current = menu?.querySelector<HTMLElement>('[aria-current="page"]');
        if (menu && current && current.offsetTop + current.clientHeight > menu.clientHeight) {
            menu.scrollTop = current.offsetTop - menu.clientHeight / 2;
        }
    }, [slug]);

    return (
        <nav
            ref={tree}
            aria-label="Documentação"
            className="relative min-h-0 space-y-4 overflow-y-auto overscroll-contain px-1 pb-8 lg:max-h-[calc(100dvh-6rem)] lg:pe-4"
        >
            {navigation.map(({ title, pages }, index) => {
                const Icon = icons[index] ?? BookOpen;
                const open = !collapsed.includes(title);
                return (
                    <div key={title}>
                        <Button
                            variant="ghost"
                            aria-expanded={open}
                            onPress={() =>
                                setCollapsed(open ? [...collapsed, title] : collapsed.filter((name) => name !== title))
                            }
                            className="min-h-11 w-full justify-start gap-2 rounded-lg px-2 text-sm font-semibold text-foreground"
                        >
                            <Icon aria-hidden="true" className="size-4 shrink-0 text-accent" />
                            <span className="truncate" title={title}>
                                {title}
                            </span>
                            <ChevronDown
                                aria-hidden="true"
                                className={`ms-auto size-4 shrink-0 text-muted ${open ? '' : '-rotate-90'}`}
                            />
                        </Button>
                        {open && (
                            <ul className="ms-4 border-s border-border">
                                {pages.map((page) => (
                                    <li key={page.slug}>
                                        <Link
                                            prefetch
                                            href={articleUrl(page.slug)}
                                            aria-current={page.slug === slug ? 'page' : undefined}
                                            onClick={onVisit}
                                            className="-ms-px flex min-h-11 items-center rounded-e-lg border-s-2 border-transparent px-4 text-sm text-muted outline-offset-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:border-accent aria-[current=page]:bg-accent/10 aria-[current=page]:font-semibold aria-[current=page]:text-accent"
                                        >
                                            <span title={page.title} className="truncate">
                                                {page.title}
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                );
            })}
        </nav>
    );
}

export function NavigationDrawer(props: NavigationProps) {
    const [open, setOpen] = useState(false);
    return (
        <Drawer isOpen={open} onOpenChange={setOpen}>
            <Button isIconOnly variant="ghost" className="size-11 shrink-0 lg:hidden" aria-label="Abrir menu">
                <Menu aria-hidden="true" className="size-5" />
            </Button>
            <Drawer.Backdrop>
                <Drawer.Content placement="left">
                    <Drawer.Dialog className="max-h-dvh gap-3 p-5">
                        <Drawer.CloseTrigger className="size-11" aria-label="Fechar menu" />
                        <Drawer.Header className="pe-9">
                            <Drawer.Heading>Documentação</Drawer.Heading>
                        </Drawer.Header>
                        <Drawer.Body className="flex min-h-0 flex-1 flex-col">
                            <ArticleTree {...props} onVisit={() => setOpen(false)} />
                        </Drawer.Body>
                        <Drawer.Footer className="shrink-0 border-t border-border pt-2">
                            <NativeLink
                                href={applicationsUrl()}
                                className="min-h-11 gap-1 text-sm font-medium text-foreground"
                            >
                                Minhas aplicações <ArrowUpRight aria-hidden="true" className="size-4" />
                            </NativeLink>
                        </Drawer.Footer>
                    </Drawer.Dialog>
                </Drawer.Content>
            </Drawer.Backdrop>
        </Drawer>
    );
}
