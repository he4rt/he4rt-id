import { compile } from '@mdx-js/mdx';
import shiki, { type RehypeShikiOptions } from '@shikijs/rehype';
import type { Root } from 'hast';
import { toString } from 'hast-util-to-string';
import slug from 'rehype-slug';
import gfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
import type { Plugin } from 'vite';

const highlighting: RehypeShikiOptions = {
    themes: { light: 'github-light', dark: 'github-dark' },
    langs: [],
    lazy: true,
    addLanguageClass: true,
    fallbackLanguage: 'text',
};

function diagrams() {
    return async (tree: Root) => {
        const { renderMermaidSVG } = await import('beautiful-mermaid');
        visit(tree, 'element', (node) => {
            if (node.tagName !== 'pre') return;
            const code = node.children[0];
            if (code?.type !== 'element' || !String(code.properties.className).includes('language-mermaid')) return;
            const svg = renderMermaidSVG(toString(code), { transparent: true, font: 'Inter' }).replace(
                /@import [^\n]+/,
                '',
            );
            node.tagName = 'img';
            node.properties = {
                src: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'),
                alt: code.data?.meta ?? 'Diagrama',
            };
            node.children = [];
        });
    };
}

export function documentation(): Plugin {
    return {
        name: 'he4rt-docs',
        enforce: 'pre',
        async transform(source, id) {
            const [path, query] = id.split('?');
            if (
                !path.includes('/panel-docs/resources/markdown/') ||
                !path.endsWith('.mdx') ||
                new URLSearchParams(query).has('raw')
            )
                return;

            const headings: { id: string; title: string; level: number }[] = [];
            const outline = () => (tree: Root) => {
                visit(tree, 'element', (node) => {
                    if (node.tagName === 'h2' || node.tagName === 'h3') {
                        headings.push({
                            id: String(node.properties.id),
                            title: toString(node),
                            level: Number(node.tagName.slice(1)),
                        });
                    }
                });
            };
            const article = await compile(
                { value: source, path },
                {
                    remarkPlugins: [gfm],
                    rehypePlugins: query === 'outline' ? [slug, outline] : [slug, diagrams, [shiki, highlighting]],
                },
            );
            return query === 'outline' ? 'export default ' + JSON.stringify(headings) : String(article);
        },
    };
}
