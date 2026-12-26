import { Link as NativeLink } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { Link } from '@inertiajs/react';
import { Layers, Menu, PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';

export interface SidebarItem {
    href: string;
    label: string;
    icon: LucideIcon;
    native?: boolean;
    group?: string;
    count?: number;
}

export interface PanelSidebarProps {
    name: string;
    label: string;
    current: string;
    items: SidebarItem[];
    footer?: SidebarItem;
    mark?: ReactNode;
    illustration?: ReactNode;
}

function SidebarLink({
    item,
    current,
    collapsed,
    close,
}: {
    item: SidebarItem;
    current?: string;
    collapsed?: boolean;
    close?: () => void;
}) {
    const Icon = item.icon;
    const props = {
        href: item.href,
        title: item.count ? `${item.label} (${item.count})` : item.label,
        'aria-current': item.href === current ? ('page' as const) : undefined,
        className: `relative flex min-h-11 min-w-0 items-center gap-3 rounded-xl text-sm font-medium text-foreground/80 outline-offset-2 transition-colors hover:bg-default/70 focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:bg-accent/15 aria-[current=page]:font-semibold aria-[current=page]:text-accent-soft-foreground motion-reduce:transition-none ${collapsed ? 'justify-center' : 'px-3'}`,
        children: (
            <>
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                    <span
                        className={
                            collapsed
                                ? 'absolute end-1 top-1 size-2 rounded-full bg-warning'
                                : 'ms-auto rounded-lg bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning tabular-nums'
                        }
                    >
                        <span className={collapsed ? 'sr-only' : undefined}>{item.count.toLocaleString('pt-BR')}</span>
                    </span>
                )}
            </>
        ),
    };
    return item.native ? (
        <NativeLink {...props} onPress={close} className={`${props.className} w-full hover:no-underline`} />
    ) : (
        <Link {...props} onClick={close} prefetch />
    );
}

function SidebarItems({
    items,
    current,
    collapsed,
    close,
}: Pick<PanelSidebarProps, 'items' | 'current'> & { collapsed?: boolean; close?: () => void }) {
    const active = items.some((item) => item.href === current) ? current : current.split(/[?#]/)[0];
    return items.map((item, index) => {
        const startsGroup = item.group && items[index - 1]?.group !== item.group;
        return (
            <div key={item.href} className={startsGroup && index > 0 && !collapsed ? 'mt-6' : undefined}>
                {startsGroup && (
                    <div
                        className={
                            collapsed
                                ? 'my-2 border-t border-separator'
                                : 'mb-2 px-3 text-xs font-semibold tracking-widest text-muted uppercase'
                        }
                    >
                        <span className={collapsed ? 'sr-only' : 'block'}>{item.group}</span>
                    </div>
                )}
                <SidebarLink item={item} current={active} collapsed={collapsed} close={close} />
            </div>
        );
    });
}

function Brand({
    name,
    label,
    collapsed,
    mark,
}: Pick<PanelSidebarProps, 'name' | 'label' | 'mark'> & { collapsed?: boolean }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <span
                className={`grid size-10 shrink-0 place-items-center rounded-xl ${mark ? 'text-accent' : 'bg-accent text-accent-foreground'}`}
                title={name}
            >
                {mark ?? <Layers aria-hidden="true" className="size-5" />}
            </span>
            <div className={collapsed ? 'sr-only' : 'min-w-0'}>
                <Typography.Paragraph weight="semibold" truncate className="tracking-tight" title={name}>
                    {name}
                </Typography.Paragraph>
                <Typography.Paragraph size="xs" color="muted" truncate title={label}>
                    {label}
                </Typography.Paragraph>
            </div>
        </div>
    );
}

export function PanelSidebar({ name, label, current, items, footer, mark, illustration }: PanelSidebarProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [open, setOpen] = useState(false);
    const toggleLabel = collapsed ? 'Expandir menu' : 'Recolher menu';
    const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

    useEffect(() => {
        if (!open) return;
        const desktop = window.matchMedia('(min-width: 64rem)');
        function closeOnDesktop() {
            if (desktop.matches) setOpen(false);
        }
        desktop.addEventListener('change', closeOnDesktop);
        return () => desktop.removeEventListener('change', closeOnDesktop);
    }, [open]);

    return (
        <>
            <aside
                className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-border bg-surface px-3 pt-5 pb-3 lg:flex ${collapsed ? 'w-20' : 'w-64'}`}
            >
                <div className={collapsed ? 'mx-auto' : 'px-2'}>
                    <Brand mark={mark} name={name} label={label} collapsed={collapsed} />
                </div>
                <nav aria-label={label} className="mt-8 flex min-h-0 flex-col gap-1 overflow-y-auto p-1">
                    <SidebarItems items={items} current={current} collapsed={collapsed} />
                </nav>
                <div className="-mx-3 mt-auto shrink-0">{!collapsed && illustration}</div>
                <div className="flex shrink-0 flex-col gap-1 border-t border-separator pt-3">
                    {footer && <SidebarLink item={footer} collapsed={collapsed} />}
                    <Button
                        variant="ghost"
                        aria-label={toggleLabel}
                        aria-expanded={!collapsed}
                        className={`min-h-11 w-full gap-3 rounded-xl px-3 text-sm text-muted ${collapsed ? 'justify-center' : 'justify-start'}`}
                        onPress={() => setCollapsed(!collapsed)}
                    >
                        <ToggleIcon aria-hidden="true" className="size-5 shrink-0" />
                        {!collapsed && toggleLabel}
                    </Button>
                </div>
            </aside>
            <header className="panel-mobile-header sticky top-0 z-10 flex min-w-0 items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3 sm:px-8 lg:hidden">
                <Brand mark={mark} name={name} label={label} />
                <Drawer isOpen={open} onOpenChange={setOpen}>
                    <Button aria-label="Abrir menu" isIconOnly variant="ghost" className="size-11 shrink-0">
                        <Menu aria-hidden="true" className="size-5" />
                    </Button>
                    <Drawer.Backdrop>
                        <Drawer.Content placement="left">
                            <Drawer.Dialog className="max-h-dvh gap-5 p-5">
                                <Drawer.CloseTrigger className="size-11" aria-label="Fechar menu" />
                                <Drawer.Header className="pe-9">
                                    <Drawer.Heading>{label}</Drawer.Heading>
                                </Drawer.Header>
                                <Drawer.Body className="flex min-h-0 flex-1 flex-col overflow-y-auto">
                                    <nav aria-label={label} className="grid shrink-0 gap-1 p-1">
                                        <SidebarItems items={items} current={current} close={() => setOpen(false)} />
                                    </nav>
                                    {illustration && <div className="mt-auto shrink-0">{illustration}</div>}
                                </Drawer.Body>
                                {footer && (
                                    <Drawer.Footer className="block shrink-0 border-t border-separator pt-4">
                                        <SidebarLink item={footer} close={() => setOpen(false)} />
                                    </Drawer.Footer>
                                )}
                            </Drawer.Dialog>
                        </Drawer.Content>
                    </Drawer.Backdrop>
                </Drawer>
            </header>
        </>
    );
}
