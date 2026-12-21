import { Link } from '@inertiajs/react';
import { Files, SearchX } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SearchField } from '@/components/ui/search-field';
import { Typography } from '@/components/ui/typography';
import type { TemplatesProps } from '../types';
import { mailUrls } from '../urls';

export function TemplateList({ templates, selected }: Pick<TemplatesProps, 'templates' | 'selected'>) {
    const [search, setSearch] = useState('');
    const filtered = templates.filter((item) =>
        (item.name + ' ' + item.title).toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')),
    );
    return (
        <Card className="ds-panel-padding min-w-0 gap-3 border border-border shadow-none">
            <div className="flex items-center gap-2">
                <Files aria-hidden="true" className="size-4 text-muted" />
                <Typography.Heading level={2}>Modelos ({templates.length})</Typography.Heading>
            </div>
            <SearchField value={search} onChange={setSearch} className="min-w-0">
                <Label className="sr-only">Buscar modelo</Label>
                <SearchField.Group className="min-h-11">
                    <SearchField.SearchIcon />
                    <SearchField.Input className="min-w-0 text-base md:text-sm" placeholder="Buscar modelo" />
                    <SearchField.ClearButton aria-label="Limpar busca" />
                </SearchField.Group>
            </SearchField>
            {filtered.length ? (
                <nav
                    aria-label="Modelos de e-mail"
                    className="grid max-h-60 min-w-0 gap-1 overflow-y-auto p-1 xl:max-h-[60dvh]"
                >
                    {filtered.map((item) => (
                        <Link
                            key={item.name}
                            href={mailUrls.templates(item.name)}
                            prefetch
                            preserveState
                            preserveScroll
                            aria-current={item.name === selected ? 'page' : undefined}
                            className="grid min-w-0 gap-1 rounded-lg p-3 hover:bg-default/60 focus-visible:outline-2 focus-visible:outline-focus aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
                        >
                            <Typography.Paragraph size="sm" className="font-semibold" title={item.title} truncate>
                                {item.title}
                            </Typography.Paragraph>
                            <Typography.Paragraph size="xs" color="muted" title={item.name} truncate>
                                {item.name}
                            </Typography.Paragraph>
                        </Link>
                    ))}
                </nav>
            ) : (
                <EmptyState title="Nenhum modelo encontrado" icon={SearchX} description="Tente outra busca." />
            )}
        </Card>
    );
}
