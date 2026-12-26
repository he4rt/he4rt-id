import { Check } from 'lucide-react';
import { Typography } from '@/components/ui/typography';
import type { SharedData } from '../lib/types';

const list = new Intl.ListFormat('pt-BR', { type: 'conjunction' });

export function consentText(application: string, shared: SharedData) {
    const kept = [
        ...(shared.name === null ? ['seu nome'] : []),
        ...(shared.email === null ? ['seu e-mail'] : []),
        'sua senha',
        'suas permissões',
    ];
    return {
        title: 'Entrar em ' + application + '?',
        description: `A aplicação receberá o mesmo identificador que as outras aplicações conectadas. Isso permite reconhecer sua conta entre elas. Ficam fora do compartilhamento ${list.format(kept)}.`,
    };
}

type ConsentDetailsProps = { email: string; destination: string; shared: SharedData };

export function ConsentDetails({ email, destination, shared }: ConsentDetailsProps) {
    const received = [
        { label: 'Seu nome', value: shared.name },
        { label: 'Seu e-mail', value: shared.email },
    ].filter(({ value }) => value !== null);
    return (
        <div className="mb-6 grid gap-4 rounded-lg border border-border p-4">
            <dl className="grid gap-3">
                <div>
                    <dt>
                        <Typography.Paragraph size="xs" color="muted">
                            Sua conta
                        </Typography.Paragraph>
                    </dt>
                    <dd className="wrap-anywhere">{email}</dd>
                </div>
                <div>
                    <dt>
                        <Typography.Paragraph size="xs" color="muted">
                            Destino
                        </Typography.Paragraph>
                    </dt>
                    <dd className="font-semibold wrap-anywhere">{destination}</dd>
                </div>
            </dl>
            {received.length > 0 && (
                <div className="border-t border-border pt-4">
                    <Typography.Paragraph size="xs" color="muted">
                        O app também vai receber
                    </Typography.Paragraph>
                    <ul className="mt-2 grid gap-2">
                        {received.map(({ label, value }) => (
                            <li key={label} className="flex min-w-0 items-start gap-2">
                                <Check aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" />
                                <span className="min-w-0 wrap-anywhere">
                                    {label}: <strong>{value}</strong>
                                </span>
                            </li>
                        ))}
                    </ul>
                    <Typography.Paragraph size="xs" color="muted" className="mt-3">
                        Se você retirar o acesso depois, o app pode manter o que já recebeu.
                    </Typography.Paragraph>
                </div>
            )}
        </div>
    );
}
