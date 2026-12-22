import { Link2, ShieldCheck } from 'lucide-react';
import { EmptyState } from '@/components/feedback/empty-state';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import type { Grant } from '../types';
import { ProductIcon } from './product-icon';
import { RevokeAccess } from './revoke-access';

export function Applications({ grants }: { grants: Grant[] }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading level={2} className="flex flex-wrap items-center gap-2">
                <ShieldCheck className="hidden size-5 text-accent min-[360px]:block" aria-hidden="true" />
                Aplicações conectadas
                <Chip size="sm" className="tabular-nums">
                    {grants.length}
                </Chip>
            </Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                As aplicações recebem o mesmo identificador da sua conta. Seu nome, e-mail e permissões ficam privados.
            </Typography.Paragraph>
            {grants.length ? (
                <ul className="min-w-0 divide-y divide-border">
                    {grants.map((grant) => (
                        <li
                            data-grant={grant.clientId}
                            key={grant.clientId}
                            className="flex min-w-0 flex-col gap-2 py-4 last:pb-0 sm:flex-row sm:items-center sm:gap-3"
                        >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                <ProductIcon clientId={grant.clientId} />
                                <div className="min-w-0">
                                    <Typography.Heading
                                        level={3}
                                        className="line-clamp-2 wrap-anywhere"
                                        title={grant.name}
                                    >
                                        {grant.name}
                                    </Typography.Heading>
                                    <Typography.Paragraph size="sm" color="muted" truncate title={grant.callback}>
                                        {new URL(grant.callback).host}
                                    </Typography.Paragraph>
                                </div>
                            </div>
                            <RevokeAccess grant={grant} />
                        </li>
                    ))}
                </ul>
            ) : (
                <EmptyState
                    icon={Link2}
                    title="Nenhuma aplicação conectada"
                    description="Entre em uma aplicação com seu He4rt ID para vê-la aqui."
                />
            )}
        </Card>
    );
}
