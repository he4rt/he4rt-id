import { Link as NativeLink } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { Link } from '@inertiajs/react';
import { Layers, Menu, PanelLeftClose, PanelLeftOpen, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';

export interface SidebarItem {
    href: string;
    label: string;
    icon: LucideIcon;
    native?: boolean;
}

export interface PanelSidebarProps {
    name: string;
    label: string;
    current: string;
    items: SidebarItem[];
    footer?: SidebarItem;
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
        title: item.label,
        'aria-current': item.href === current ? ('page' as const) : undefined,
        className: `flex min-h-11 min-w-0 items-center gap-3 rounded-xl px-3 text-sm font-medium text-foreground/80 outline-offset-2 transition-colors hover:bg-default/70 focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:bg-accent-soft aria-[current=page]:text-accent-soft-foreground motion-reduce:transition-none ${collapsed ? 'justify-center' : ''}`,
        children: (
            <>
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span className={collapsed ? 'sr-only' : 'truncate'}>{item.label}</span>
            </>
        ),
    };
    return item.native ? (
        <NativeLink {...props} onPress={close} className={`${props.className} w-full hover:no-underline`} />
    ) : (
        <Link {...props} onClick={close} prefetch />
    );
}

function Brand({ name, label, collapsed }: Pick<PanelSidebarProps, 'name' | 'label'> & { collapsed?: boolean }) {
    return (
        <div className="flex min-w-0 items-center gap-3">
            <span
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"
                title={name}
            >
                <Layers aria-hidden="true" className="size-5" />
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

export function PanelSidebar({ name, label, current, items, footer }: PanelSidebarProps) {
    const [collapsed, setCollapsed] = useState(false);
    const [open, setOpen] = useState(false);
    const toggleLabel = collapsed ? 'Expandir menu' : 'Recolher menu';
    const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;
    const path = current.split(/[?#]/)[0];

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
                className={`sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 border-r border-border bg-surface px-4 py-6 lg:flex ${collapsed ? 'w-20' : 'w-64 xl:w-72'}`}
            >
                <div className={collapsed ? 'px-1' : 'px-3'}>
                    <Brand name={name} label={label} collapsed={collapsed} />
                </div>
                <nav aria-label={label} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-1">
                    {items.map((item) => (
                        <SidebarLink key={item.href} item={item} current={path} collapsed={collapsed} />
                    ))}
                </nav>
                <div className="flex flex-col gap-1 border-t border-separator pt-4">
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
            <header className="flex min-w-0 items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3 sm:px-8 lg:hidden">
                <Brand name={name} label={label} />
                <Drawer isOpen={open} onOpenChange={setOpen}>
                    <Button aria-label="Abrir menu" isIconOnly variant="ghost" className="size-11 shrink-0">
                        <Menu aria-hidden="true" className="size-5" />
                    </Button>
                    <Drawer.Backdrop>
                        <Drawer.Content placement="left">
                            <Drawer.Dialog className="max-h-dvh gap-5 p-5">
                                <Drawer.CloseTrigger aria-label="Fechar menu" />
                                <Drawer.Header className="pe-9">
                                    <Drawer.Heading>{label}</Drawer.Heading>
                                </Drawer.Header>
                                <Drawer.Body className="min-h-0 flex-1 overflow-y-auto">
                                    <nav aria-label={label} className="grid gap-1 p-1">
                                        {items.map((item) => (
                                            <SidebarLink
                                                key={item.href}
                                                item={item}
                                                current={path}
                                                close={() => setOpen(false)}
                                            />
                                        ))}
                                    </nav>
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
