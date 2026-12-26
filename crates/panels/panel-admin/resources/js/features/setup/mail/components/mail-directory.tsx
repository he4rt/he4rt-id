import { useDirectoryItem } from '../../../../hooks/use-directory-item';
import { Form, Link, router } from '@inertiajs/react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Inbox, SearchX } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { SubmitButton } from '@/components/forms/submit-button';
import { ResultsPagination } from '@/components/navigation/results-pagination';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { ListBox } from '@/components/ui/list-box';
import { SearchField } from '@/components/ui/search-field';
import { Typography } from '@/components/ui/typography';
import type { Label as Choice, MailDirectoryProps } from '../types';
import { mailUrls } from '../urls';
import { MailState, MailTime } from './mail-state';

const options = {
    only: ['messages', 'filters', 'total', 'pageSize', 'status'],
    preserveState: true,
    preserveScroll: true,
};
const directions = [
    { value: 'inbound', label: 'Recebidos' },
    { value: 'outbound', label: 'Enviados' },
];

function Filter({
    label,
    name,
    choices,
    value,
    disabled,
}: {
    label: string;
    name: string;
    choices: Choice<string>[];
    value: string | null;
    disabled: boolean;
}) {
    return (
        <Select name={name} defaultValue={value ?? 'all'} isDisabled={disabled} className="min-w-0">
            <Label>{label}</Label>
            <Select.Trigger className="min-h-11 md:min-h-10">
                <Select.Value className="min-w-0 truncate" />
                <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
                <ListBox>
                    <ListBox.Item id="all" textValue="Todos">
                        Todos
                        <ListBox.ItemIndicator />
                    </ListBox.Item>
                    {choices.map((item) => (
                        <ListBox.Item key={item.value} id={item.value} textValue={item.label}>
                            {item.label}
                            <ListBox.ItemIndicator />
                        </ListBox.Item>
                    ))}
                </ListBox>
            </Select.Popover>
        </Select>
    );
}

export function MailDirectory({ messages, filters, pageSize, total, states }: MailDirectoryProps) {
    const item = useDirectoryItem('mail/show');
    const [pending, setPending] = useState(false);
    const filtered = Boolean(filters.search || filters.direction || filters.state || filters.page > 1);
    const visit = { ...options, onStart: () => setPending(true), onFinish: () => setPending(false) };
    return (
        <Card className="ds-panel-padding min-w-0 gap-4 border border-border shadow-none">
            <Form
                action={mailUrls.index()}
                key={JSON.stringify(filters)}
                options={options}
                onStart={visit.onStart}
                onFinish={visit.onFinish}
                transform={(fields) =>
                    Object.fromEntries(
                        Object.entries(fields).filter(
                            ([name, value]) => (name === 'search' || value !== 'all') && value !== '',
                        ),
                    )
                }
                className="grid min-w-0 grid-cols-2 items-end gap-3 md:grid-cols-[minmax(0,1fr)_9rem_10rem_auto]"
            >
                <SearchField
                    name="search"
                    defaultValue={filters.search}
                    isReadOnly={pending}
                    className="col-span-2 min-w-0 md:col-span-1"
                >
                    <Label>Buscar e-mails</Label>
                    <SearchField.Group className="min-h-11 md:min-h-10">
                        <SearchField.SearchIcon />
                        <SearchField.Input
                            placeholder="Assunto, endereço ou ID"
                            maxLength={255}
                            className="min-w-0 text-base md:text-sm"
                        />
                        <SearchField.ClearButton aria-label="Limpar busca" />
                    </SearchField.Group>
                </SearchField>
                <Filter
                    name="direction"
                    label="Direção"
                    choices={directions}
                    value={filters.direction}
                    disabled={pending}
                />
                <Filter name="state" label="Estado" choices={states} value={filters.state} disabled={pending} />
                <SubmitButton
                    variant="secondary"
                    pendingLabel="Buscando"
                    className="col-span-2 min-h-11 md:col-span-1 md:min-h-10"
                    isDisabled={pending}
                >
                    Buscar
                </SubmitButton>
            </Form>
            {!messages.length ? (
                filtered ? (
                    <EmptyState
                        icon={SearchX}
                        title="Nenhum e-mail encontrado"
                        description="Tente outro termo ou remova os filtros."
                        action={
                            <Link href={mailUrls.index()} prefetch className={buttonVariants({ variant: 'secondary' })}>
                                Limpar filtros
                            </Link>
                        }
                    />
                ) : (
                    <EmptyState
                        icon={Inbox}
                        title="Nenhuma mensagem registrada"
                        description="O histórico começa quando o provedor envia o primeiro evento. Confira a configuração do webhook se já enviou um teste."
                    />
                )
            ) : (
                <ul className="min-w-0 divide-y divide-border" aria-busy={pending}>
                    {messages.map((message) => {
                        const inbound = message.direction.value === 'inbound';
                        const Icon = inbound ? ArrowDownLeft : ArrowUpRight;
                        const address = (inbound ? message.sender : message.recipients) || 'Endereço indisponível';
                        return (
                            <li key={message.id}>
                                <Link
                                    {...item(message.id)}
                                    href={mailUrls.show(message.id)}
                                    prefetch="click"
                                    className="group flex min-w-0 items-center gap-3 rounded-lg px-1 py-3 hover:bg-default/60 focus-visible:outline-2 focus-visible:outline-focus md:px-2"
                                >
                                    <div
                                        className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-default text-muted sm:flex"
                                        aria-label={message.direction.label}
                                    >
                                        <Icon aria-hidden="true" className="size-4" />
                                    </div>
                                    <div className="grid min-w-0 flex-1 gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                                        <div className="min-w-0">
                                            <Typography.Heading
                                                level={2}
                                                truncate
                                                title={message.subject}
                                                className="group-hover:text-accent"
                                            >
                                                {message.subject || '(Sem assunto)'}
                                            </Typography.Heading>
                                            <Typography.Paragraph color="muted" size="sm" truncate title={address}>
                                                {inbound ? 'De ' : 'Para '}
                                                {address}
                                            </Typography.Paragraph>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end md:gap-1">
                                            <MailState state={message.state} />
                                            <MailTime date={message.lastEventAt} />
                                        </div>
                                    </div>
                                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
            {total > pageSize && messages.length > 0 && (
                <div inert={pending} aria-busy={pending}>
                    <ResultsPagination
                        page={filters.page}
                        pageSize={pageSize}
                        total={total}
                        label="Páginas do histórico de e-mails"
                        onPageChange={(page) => router.get(mailUrls.index(), { ...filters, page }, visit)}
                    />
                </div>
            )}
        </Card>
    );
}
