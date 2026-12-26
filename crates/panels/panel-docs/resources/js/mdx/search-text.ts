const sources = import.meta.glob<string>('../../markdown/**/*.mdx', {
    query: '?raw',
    import: 'default',
    eager: true,
});

export const text = Object.fromEntries(
    Object.entries(sources).map(([path, source]) => [
        path.slice('../../markdown/'.length, -'.mdx'.length),
        source.replace(/^<\/?\w+[^>]*>$/gm, ''),
    ]),
);
