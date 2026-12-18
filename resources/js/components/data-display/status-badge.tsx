import { Chip } from '@/components/ui/chip';
import { CircleCheck, CircleDashed, CircleX, Clock, Info } from 'lucide-react';

const indicators = {
    default: CircleDashed,
    accent: Info,
    success: CircleCheck,
    warning: Clock,
    danger: CircleX,
};

export interface StatusBadgeProps {
    status: keyof typeof indicators;
    children: string;
}

export function StatusBadge({ status, children }: StatusBadgeProps) {
    const Indicator = indicators[status];
    return (
        <Chip color={status} size="sm" variant="soft" className="max-w-full">
            <Indicator aria-hidden="true" className="size-3.5 shrink-0" />
            <Chip.Label className="min-w-0 truncate" title={children}>
                {children}
            </Chip.Label>
        </Chip>
    );
}
