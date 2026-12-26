import { lazy, Suspense } from 'react';
import type { MDXModule } from 'mdx/types';
import type { Heading } from '../features/documentation/articles/types';
import { components } from './components';
import './prose.css';

const modules = import.meta.glob<MDXModule>('../../markdown/**/*.mdx');
const articles = Object.fromEntries(Object.entries(modules).map(([path, load]) => [path, lazy(load)]));
const outlines = import.meta.glob<Heading[]>('../../markdown/**/*.mdx', {
    query: '?outline',
    import: 'default',
    eager: true,
});

function pathFor(slug: string) {
    return `../../markdown/${slug}.mdx`;
}

export function headingsFor(slug: string) {
    return outlines[pathFor(slug)];
}

export async function searchText() {
    return (await import('./search-text')).text;
}

export function Article({ slug }: { slug: string }) {
    const Content = articles[pathFor(slug)];
    return (
        <div className="docs-prose min-w-0 wrap-anywhere">
            <Suspense
                key={slug}
                fallback={
                    <div role="status" className="min-h-64 text-sm text-muted">
                        Carregando artigo…
                    </div>
                }
            >
                <Content components={components} />
            </Suspense>
        </div>
    );
}
