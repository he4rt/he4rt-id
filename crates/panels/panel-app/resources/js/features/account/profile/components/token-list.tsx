import { FormSection } from '@/components/forms/form-section';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/ui/typography';
import type { TokenRow } from '../types';
import { profileUrls } from '../urls';

const date = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
});

export function TokenList({ tokens }: { tokens: TokenRow[] }) {
    return (
        <FormSection
            title="Seus tokens"
            description="Revogue os tokens que você não usa mais. Os horários seguem o fuso de Brasília."
        >
            {tokens.length === 0 && (
                <Typography.Paragraph color="muted" size="sm">
                    Você ainda não tem tokens.
                </Typography.Paragraph>
            )}
            <ul className="divide-y divide-border">
                {tokens.map((token) => (
                    <li key={token.id} className="flex min-w-0 flex-wrap items-center gap-3 py-4 first:pt-0">
                        <div className="min-w-0 flex-1 basis-52">
                            <Typography.Paragraph weight="semibold" className="wrap-anywhere">
                                <bdi>{token.name}</bdi> · #{token.id}
                            </Typography.Paragraph>
                            <Typography.Paragraph color="muted" size="sm">
                                {token.lastUsedAt
                                    ? 'Último uso em ' + date.format(new Date(token.lastUsedAt))
                                    : 'Ainda sem uso'}
                            </Typography.Paragraph>
                            {token.expiresAt && (
                                <Typography.Paragraph color="muted" size="sm">
                                    Validade até {date.format(new Date(token.expiresAt))}
                                </Typography.Paragraph>
                            )}
                        </div>
                        <ConfirmVisit
                            method="delete"
                            action={profileUrls.token(token.id)}
                            title={`Revogar token #${token.id}?`}
                            description={`As ferramentas que usam o token “${token.name}” (#${token.id}) perderão o acesso imediatamente.`}
                            trigger={
                                <Button variant="danger-soft" className="min-h-11 w-full sm:w-auto">
                                    Revogar token<span className="sr-only">{` ${token.name}, #${token.id}`}</span>
                                </Button>
                            }
                            confirmLabel="Revogar"
                            destructive
                        />
                    </li>
                ))}
            </ul>
        </FormSection>
    );
}
