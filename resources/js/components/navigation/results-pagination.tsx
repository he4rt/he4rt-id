import { Pagination } from '@/components/ui/pagination';

export interface ResultsPaginationProps {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
    label?: string;
}

export function ResultsPagination({
    page,
    pageSize,
    total,
    onPageChange,
    label = 'Paginação',
}: ResultsPaginationProps) {
    const start = (page - 1) * pageSize;
    const end = Math.min(page * pageSize, total);

    return (
        <Pagination aria-label={label} className="flex-row flex-wrap gap-2">
            <Pagination.Summary aria-live="polite" aria-atomic="true" className="self-center tabular-nums">
                {total === 0 ? 'Nenhum resultado' : `${start + 1}–${end} de ${total}`}
            </Pagination.Summary>
            <Pagination.Content>
                <Pagination.Item>
                    <Pagination.Previous
                        aria-label="Página anterior"
                        isDisabled={page <= 1}
                        onPress={() => onPageChange(page - 1)}
                    >
                        <Pagination.PreviousIcon />
                        <span className="hidden sm:inline">Anterior</span>
                    </Pagination.Previous>
                </Pagination.Item>
                <Pagination.Item>
                    <Pagination.Next
                        aria-label="Próxima página"
                        isDisabled={end >= total}
                        onPress={() => onPageChange(page + 1)}
                    >
                        <span className="hidden sm:inline">Próxima</span>
                        <Pagination.NextIcon />
                    </Pagination.Next>
                </Pagination.Item>
            </Pagination.Content>
        </Pagination>
    );
}
