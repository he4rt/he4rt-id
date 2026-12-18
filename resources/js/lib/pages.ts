import type { ResolvedComponent } from '@inertiajs/react';

type PageModule = { default: ResolvedComponent };

export async function findPage(pages: Record<string, () => Promise<unknown>>, name: string) {
    const [feature, page] = name.split('/');
    const matches = Object.keys(pages).filter((path) => path.endsWith(`/${feature}/pages/${page}.tsx`));

    if (matches.length !== 1) {
        throw new Error(`Page "${name}" matches ${matches.length} files.`);
    }

    const module = (await pages[matches[0]]()) as PageModule;

    return module.default;
}
