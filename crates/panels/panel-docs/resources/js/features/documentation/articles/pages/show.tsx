import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { Article, headingsFor } from '../../../../mdx';
import { ArticleActions } from '../components/article-actions';
import { ArticleFooter } from '../components/article-footer';
import { ArticleTree } from '../components/article-tree';
import { Header } from '../components/header';
import { ContentsDropdown, TableOfContents } from '../components/table-of-contents';
import type { ArticlePage } from '../types';

export default function Show({ slug, navigation, markdown }: ArticlePage) {
    const pages = navigation.flatMap((section) => section.pages);
    const index = pages.findIndex((page) => page.slug === slug);
    const current = pages[index];
    const section = navigation.find((group) => group.pages.includes(current));
    const headings = headingsFor(slug);
    return (
        <>
            <Link
                href="#artigo"
                className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-surface focus:p-3 focus:text-foreground"
            >
                Pular para o artigo
            </Link>
            <Header navigation={navigation} slug={slug} />
            <div className="mx-auto grid max-w-[90rem] grid-cols-1 items-start gap-8 px-4 sm:px-6 lg:grid-cols-[16rem_minmax(0,1fr)] lg:px-8 xl:grid-cols-[16rem_minmax(0,1fr)_14rem] xl:gap-12">
                <aside className="sticky top-24 hidden border-e border-border lg:block">
                    <ArticleTree navigation={navigation} slug={slug} />
                </aside>
                <main className="mx-auto w-full max-w-3xl min-w-0 pt-5 pb-16 lg:pt-8">
                    <div className="mb-5 flex min-h-11 flex-wrap items-center justify-between gap-2">
                        <span className="hidden text-sm font-medium text-accent xl:block">{section?.title}</span>
                        <ContentsDropdown headings={headings} />
                        <div id="artigo" tabIndex={-1} className="flex rounded-xl focus-visible:outline-focus">
                            <ArticleActions headings={headings} slug={slug} markdown={markdown} />
                        </div>
                    </div>
                    <article className="docs-article min-w-0 wrap-anywhere">
                        <header className="mb-7">
                            <Typography.Heading level={1} className="text-balance sm:text-4xl">
                                {current.title}
                            </Typography.Heading>
                            <Typography.Paragraph color="muted" className="mt-4 text-pretty">
                                {current.description}
                            </Typography.Paragraph>
                        </header>
                        <Article slug={slug} />
                    </article>
                    <ArticleFooter previous={pages[index - 1]} next={pages[index + 1]} />
                </main>
                <TableOfContents key={slug} headings={headings} />
            </div>
        </>
    );
}
