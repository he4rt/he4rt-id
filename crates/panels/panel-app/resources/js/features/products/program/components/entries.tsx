import { Form } from '@inertiajs/react';
import { Check, Clock, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Spinner } from '@/components/ui/spinner';
import { Typography } from '@/components/ui/typography';
import { programs } from '../catalog';
import type { ProductId, ProgramPage } from '../types';
import { urls } from '../urls';

type ToggleProps = { product: ProductId; entry: number; label: string; selected: boolean };

function Toggle({ product, entry, label, selected }: ToggleProps) {
    const Icon = selected ? Check : Plus;
    return (
        <Form action={urls.selection(product, entry)} method="put" options={{ preserveScroll: true }}>
            {({ processing }) => (
                <Button
                    type="submit"
                    isIconOnly
                    variant={selected ? 'primary' : 'outline'}
                    className="size-11 rounded-full"
                    aria-label={label}
                    aria-pressed={selected}
                    isPending={processing}
                >
                    {processing ? (
                        <Spinner size="sm" color="current" aria-label="Salvando" />
                    ) : (
                        <Icon className="size-4" aria-hidden="true" />
                    )}
                </Button>
            )}
        </Form>
    );
}

export function Entries({ product, member }: Pick<ProgramPage, 'product' | 'member'>) {
    const program = programs[product];
    return (
        <section className="min-w-0">
            <Typography.Heading level={2} className="flex items-center gap-2">
                {program.list}
                <Chip size="sm" color="accent" className="tabular-nums">
                    {program.entries.length}
                </Chip>
            </Typography.Heading>
            {member && (
                <Typography.Paragraph size="sm" color="muted" className="mt-1">
                    Use o botão + para {program.action.toLocaleLowerCase('pt-BR')}.
                </Typography.Paragraph>
            )}
            <ol className="mt-4 divide-y divide-border border-t border-border">
                {program.entries.map(({ id, marker, title, topic, duration }) => {
                    const selected = member?.selections.includes(id) ?? false;
                    return (
                        <li key={id} className="flex min-w-0 items-center gap-4 py-5">
                            <span
                                data-selected={selected}
                                className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent/10 text-sm font-semibold text-accent tabular-nums data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                            >
                                {marker}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-1 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <Typography.Heading level={3}>{title}</Typography.Heading>
                                    <Typography.Paragraph size="sm" color="muted" className="mt-1">
                                        {topic}
                                    </Typography.Paragraph>
                                </div>
                                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm text-muted tabular-nums">
                                    <Clock className="size-4" aria-hidden="true" /> {duration}
                                </span>
                            </div>
                            {member && (
                                <Toggle
                                    product={product}
                                    entry={id}
                                    label={`${program.action} · ${title}`}
                                    selected={selected}
                                />
                            )}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
