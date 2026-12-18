import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { EmptyState } from '@/components/feedback/empty-state';
import { ResultsPagination } from '@/components/navigation/results-pagination';
import { Button } from '@/components/ui/button';
import { SearchField } from '@/components/ui/search-field';
import { Spinner } from '@/components/ui/spinner';
import { Table, type SortDescriptor } from '@/components/ui/table';
import { ArrowUpDown, SearchX } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';

export interface DataTableColumn<Row> {
    id: string;
    label: string;
    render: (row: Row) => ReactNode;
    sortValue?: (row: Row) => string | number;
}

export interface DataTableProps<Row> {
    title: string;
    rows?: readonly Row[];
    columns: readonly DataTableColumn<Row>[];
    pageSize?: number;
    searchText?: (row: Row) => string;
    searchLabel?: string;
    emptyState?: ReactNode;
}

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

function normalize(text: string) {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function DataTable<Row extends { id: number | string }>({
    title,
    rows,
    columns,
    pageSize = 10,
    searchText,
    searchLabel = 'Buscar',
    emptyState,
}: DataTableProps<Row>) {
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<SortDescriptor>();
    const [page, setPage] = useState(1);
    const input = useRef<HTMLInputElement>(null);

    const term = normalize(query);
    const items = rows ?? [];
    const filtered = searchText && term ? items.filter((row) => normalize(searchText(row)).includes(term)) : items;
    const sortValue = columns.find((column) => column.id === sort?.column)?.sortValue;
    const sorted = sortValue
        ? [...filtered].sort((a, b) => {
              const left = sortValue(a);
              const right = sortValue(b);
              const order =
                  typeof left === 'number' && typeof right === 'number'
                      ? left - right
                      : collator.compare(String(left), String(right));
              return sort?.direction === 'descending' ? -order : order;
          })
        : filtered;
    const size = Number.isInteger(pageSize) && pageSize > 0 ? pageSize : 10;
    const current = Math.min(page, Math.ceil(sorted.length / size) || 1);
    const visible = sorted.slice((current - 1) * size, current * size);

    function search(value: string) {
        setQuery(value);
        setPage(1);
    }

    function renderResults() {
        if (!rows) {
            return (
                <Typography.Paragraph
                    size="sm"
                    color="muted"
                    className="flex min-h-48 items-center justify-center gap-2"
                    role="status"
                >
                    <Spinner size="sm" aria-hidden="true" /> Carregando dados…
                </Typography.Paragraph>
            );
        }

        if (!visible.length) {
            if (!term || !searchText) return emptyState ?? <EmptyState title="Nenhum registro" />;
            return (
                <EmptyState
                    icon={SearchX}
                    title="Nenhum resultado"
                    description="Tente outro termo ou limpe a busca para ver todos os registros."
                    action={
                        <Button
                            variant="secondary"
                            onPress={() => {
                                search('');
                                input.current?.focus();
                            }}
                        >
                            Limpar busca
                        </Button>
                    }
                />
            );
        }

        return (
            <Table variant="secondary">
                <Table.ScrollContainer>
                    <Table.Content
                        aria-label={title}
                        sortDescriptor={sort}
                        onSortChange={(next) => {
                            setSort(next);
                            setPage(1);
                        }}
                    >
                        <Table.Header>
                            {columns.map((column) => (
                                <Table.Column
                                    key={column.id}
                                    id={column.id}
                                    textValue={column.label}
                                    isRowHeader={column.id === columns[0].id}
                                    allowsSorting={!!column.sortValue}
                                    className="whitespace-nowrap"
                                >
                                    {({ sortDirection }) =>
                                        column.sortValue ? (
                                            <Table.SortableColumnHeader className="gap-2" sortDirection={sortDirection}>
                                                {column.label}
                                                {!sortDirection && (
                                                    <ArrowUpDown aria-hidden="true" className="size-3" />
                                                )}
                                            </Table.SortableColumnHeader>
                                        ) : (
                                            column.label
                                        )
                                    }
                                </Table.Column>
                            ))}
                        </Table.Header>
                        <Table.Body>
                            {visible.map((row) => (
                                <Table.Row key={row.id} id={row.id}>
                                    {columns.map((column) => (
                                        <Table.Cell key={column.id} className="whitespace-nowrap">
                                            {column.render(row)}
                                        </Table.Cell>
                                    ))}
                                </Table.Row>
                            ))}
                        </Table.Body>
                    </Table.Content>
                </Table.ScrollContainer>
                <Table.Footer className="px-0 pt-4 pb-0">
                    <ResultsPagination
                        page={current}
                        pageSize={size}
                        total={sorted.length}
                        onPageChange={setPage}
                        label={`Paginação de ${title}`}
                    />
                </Table.Footer>
            </Table>
        );
    }

    return (
        <Card<'section'>
            render={(props) => <section {...props} />}
            className="ds-panel-padding grid min-w-0 grid-cols-1 gap-4 border border-border shadow-none"
        >
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Typography.Heading level={2} className="min-w-0" truncate title={title}>
                    {title}
                </Typography.Heading>
                {searchText && (
                    <SearchField
                        aria-label={searchLabel}
                        value={query}
                        onChange={search}
                        isDisabled={!rows}
                        variant="secondary"
                        className="w-full sm:max-w-xs"
                    >
                        <SearchField.Group className="min-h-10">
                            <SearchField.SearchIcon />
                            <SearchField.Input
                                ref={input}
                                className="min-w-0 text-base md:text-sm"
                                placeholder={searchLabel}
                            />
                            <SearchField.ClearButton aria-label="Apagar texto" className="size-7" />
                        </SearchField.Group>
                    </SearchField>
                )}
            </div>
            {renderResults()}
        </Card>
    );
}
