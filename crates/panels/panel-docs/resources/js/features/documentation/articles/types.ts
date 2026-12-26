export type PageInfo = {
    slug: string;
    title: string;
    description: string;
};

export type Section = {
    title: string;
    pages: PageInfo[];
};

export type ArticlePage = {
    slug: string;
    navigation: Section[];
    markdown: string;
};

export type NavigationProps = Pick<ArticlePage, 'slug' | 'navigation'>;

export type Heading = {
    level: 2 | 3;
    id: string;
    title: string;
};
