import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { HeartMark } from '@/components/heart-mark';
import { Button } from '@/components/ui/button';
import { Link as NativeLink } from '@/components/ui/link';
import type { NavigationProps } from '../types';
import { articleUrl, developersUrl } from '../urls';
import { NavigationDrawer } from './article-tree';
import { SearchDialog } from './search-dialog';

const themeKey = 'he4rt-docs-theme';

function applyTheme(dark: boolean) {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', dark);
}

try {
    applyTheme(localStorage.getItem(themeKey) !== 'light');
} catch {
    // Keep the server default if storage is restricted.
}

function ThemeToggle() {
    const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
    function change() {
        applyTheme(!dark);
        setDark(!dark);
        try {
            localStorage.setItem(themeKey, dark ? 'light' : 'dark');
        } catch {
            // The theme still works for this visit.
        }
    }
    const Icon = dark ? Sun : Moon;
    return (
        <Button
            isIconOnly
            aria-label={dark ? 'Usar tema claro' : 'Usar tema escuro'}
            onPress={change}
            variant="ghost"
            className="size-11 shrink-0 text-muted"
        >
            <Icon aria-hidden="true" className="size-5" />
        </Button>
    );
}

export function Header({ navigation, slug }: NavigationProps) {
    const { name } = usePage<{ name: string }>().props;
    return (
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-1 px-3 sm:gap-3 sm:px-6 lg:grid lg:h-18 lg:grid-cols-[16rem_minmax(0,1fr)_auto] lg:gap-8 lg:px-8 xl:grid-cols-[16rem_minmax(0,1fr)_14rem] xl:gap-12">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <NavigationDrawer navigation={navigation} slug={slug} />
                    <Link
                        href={articleUrl('index')}
                        prefetch
                        className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-focus"
                    >
                        <HeartMark className="h-6 w-7" />
                        <span title={name} className="truncate">
                            {name}
                        </span>
                        <span aria-hidden="true" className="font-light text-muted/70">
                            /
                        </span>
                        <span className="text-base font-medium text-muted">Docs</span>
                    </Link>
                </div>
                <div className="lg:mx-auto lg:w-full lg:max-w-3xl">
                    <SearchDialog navigation={navigation} />
                </div>
                <div className="flex items-center justify-end gap-4">
                    <NativeLink
                        href={developersUrl()}
                        className="hidden min-h-11 items-center gap-1.5 text-sm font-medium text-foreground hover:text-accent lg:inline-flex"
                    >
                        Conhecer a integração <ArrowUpRight aria-hidden="true" className="size-4 text-muted" />
                    </NativeLink>
                    <ThemeToggle />
                </div>
            </div>
        </header>
    );
}
