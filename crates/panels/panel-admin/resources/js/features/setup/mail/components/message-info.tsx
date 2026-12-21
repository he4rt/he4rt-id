import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { MailPageProps } from '../types';
import { MailState, MailTime } from './mail-state';

export function EnvelopeField({ label, value }: { label: string; value?: string | null }) {
    if (!value) return null;
    return (
        <div className="grid min-w-0 gap-1 sm:grid-cols-[7rem_minmax(0,1fr)]">
            <dt>
                <Typography.Paragraph size="sm" color="muted">
                    {label}
                </Typography.Paragraph>
            </dt>
            <dd>
                <Typography.Paragraph size="sm" className="wrap-anywhere">
                    {value}
                </Typography.Paragraph>
            </dd>
        </div>
    );
}

export function Envelope({ message, provider, externalId, transportId, content }: MailPageProps) {
    return (
        <Card className="ds-panel-padding min-w-0 gap-3 border border-border shadow-none">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Typography.Heading level={2}>Detalhes</Typography.Heading>
                <MailState state={message.state} />
            </div>
            <dl className="grid min-w-0 gap-2">
                <EnvelopeField label="De" value={message.sender || 'Indisponível'} />
                <EnvelopeField label="Para" value={message.recipients || 'Indisponível'} />
                <EnvelopeField label="CC" value={content?.cc.join(', ')} />
                <EnvelopeField label="CCO" value={content?.bcc.join(', ')} />
                <EnvelopeField label="Responder a" value={content?.replyTo.join(', ')} />
                <EnvelopeField label="Provedor" value={provider} />
                <EnvelopeField label="ID do envio" value={transportId} />
                <EnvelopeField label="ID no provedor" value={externalId} />
                <EnvelopeField label="Message-ID" value={content?.messageId} />
                <EnvelopeField
                    label="Tags"
                    value={content?.tags.map(([name, value]) => name + ' = ' + value).join(', ')}
                />
                <EnvelopeField
                    label="Autenticação"
                    value={content?.authentication
                        .map(([name, value]) => name.toUpperCase() + ' · ' + value)
                        .join(', ')}
                />
            </dl>
        </Card>
    );
}

export function Timeline({ events }: Pick<MailPageProps, 'events'>) {
    return (
        <Card className="ds-panel-padding min-w-0 gap-4 border border-border shadow-none">
            <Typography.Heading level={2}>Histórico de eventos</Typography.Heading>
            <ol className="max-h-96 divide-y divide-border overflow-y-auto">
                {events.map((event) => (
                    <li key={event.id} className="grid min-w-0 gap-1.5 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <MailState state={event.kind} />
                            <MailTime date={event.occurredAt} />
                        </div>
                        {event.detail && (
                            <Typography.Paragraph size="sm" className="wrap-anywhere">
                                {event.detail}
                            </Typography.Paragraph>
                        )}
                    </li>
                ))}
            </ol>
        </Card>
    );
}
