import { useId, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ListBox } from '@/components/ui/list-box';
import { Select } from '@/components/ui/select';
import { TextField } from '@/components/ui/text-field';
import type { Listing } from '../types';

type Audit = Extract<Listing, { value: 'audit' }>;

export function AuditFilters({ section, pending }: { section: Audit; pending: boolean }) {
    const { filters, operations } = section.data;
    const id = useId();
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const reversed = from && to && from > to;
    const field = 'min-h-11 w-full min-w-0 text-base md:text-sm';

    return (
        <div className="grid min-w-0 basis-full items-end gap-3 min-[23rem]:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_1fr]">
            <Select
                name="operation"
                defaultValue={filters.operation ?? 'all'}
                isDisabled={pending}
                className="min-w-0 min-[23rem]:col-span-2 xl:col-span-1"
            >
                <Label>Operação</Label>
                <Select.Trigger className={field}>
                    <Select.Value className="min-w-0 truncate" />
                    <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                    <ListBox>
                        <ListBox.Item id="all" textValue="Todas">
                            Todas
                            <ListBox.ItemIndicator />
                        </ListBox.Item>
                        {operations.map(({ value, label }) => (
                            <ListBox.Item key={value} id={value} textValue={label}>
                                {label}
                                <ListBox.ItemIndicator />
                            </ListBox.Item>
                        ))}
                    </ListBox>
                </Select.Popover>
            </Select>
            <TextField
                className="min-w-0"
                name="actor"
                defaultValue={filters.actor}
                pattern="#?[0-9]+"
                maxLength={32}
                isReadOnly={pending}
            >
                <Label>Operador</Label>
                <Input className={field} placeholder="ID da conta" />
            </TextField>
            <TextField
                className="min-w-0"
                name="target"
                defaultValue={filters.target}
                maxLength={128}
                isReadOnly={pending}
            >
                <Label>Alvo</Label>
                <Input className={field} placeholder="ID ou chave" />
            </TextField>
            <div className="grid min-w-0 gap-1">
                <Label htmlFor={id + '-from'}>De</Label>
                <Input
                    className={field}
                    id={id + '-from'}
                    name="from"
                    type="date"
                    readOnly={pending}
                    value={from}
                    max={to || '9999-12-31'}
                    onChange={(event) => setFrom(event.target.value)}
                />
            </div>
            <div className="grid min-w-0 gap-1">
                <Label htmlFor={id + '-to'}>Até</Label>
                <Input
                    className={field}
                    id={id + '-to'}
                    name="to"
                    type="date"
                    readOnly={pending}
                    value={to}
                    min={from}
                    max="9999-12-31"
                    onChange={(event) => setTo(event.target.value)}
                />
            </div>
            <span className="col-span-full text-xs text-muted">
                As datas seguem o horário de Brasília e incluem o dia final.
            </span>
            {reversed && (
                <span role="alert" className="col-span-full text-sm text-danger">
                    Escolha uma data final igual ou posterior à inicial.
                </span>
            )}
        </div>
    );
}
