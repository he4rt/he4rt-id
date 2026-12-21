import { Typography } from '@/components/ui/typography';
import type { TemplatePreview, TemplateVariable } from '../types';
import { EnvelopeField } from './message-info';

const sources: Record<TemplateVariable['origin'], string> = {
    mailable: 'Mailable do Laravel',
    example: 'Arquivo .preview.json',
    generated: 'Exemplo automático',
};

function valueType(value: unknown) {
    if (value === null) return 'Nulo';
    if (Array.isArray(value)) return 'Lista';
    if (typeof value === 'boolean') return 'Booleano';
    if (typeof value === 'number') return 'Número';
    if (typeof value === 'string') return 'Texto';
    return 'Objeto';
}

export function TemplateVariables({ preview }: { preview: TemplatePreview }) {
    const { variables, globals } = preview;
    return (
        <div className="grid min-w-0 gap-5">
            <section className="grid min-w-0 gap-2">
                <Typography.Heading level={3}>Variáveis do modelo ({variables.length})</Typography.Heading>
                <Typography.Paragraph size="sm" color="muted">
                    {variables.length
                        ? 'Os tipos e valores de exemplo podem mudar no envio.'
                        : 'Este modelo não usa variáveis próprias.'}
                </Typography.Paragraph>
                {variables.length > 0 && (
                    <dl className="grid min-w-0 divide-y divide-border rounded-lg border border-border px-3">
                        {variables.map(({ path, origin, value }) => (
                            <div
                                key={path}
                                className="grid min-w-0 gap-2 py-3 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:items-center"
                            >
                                <dt className="grid min-w-0 justify-items-start gap-1">
                                    <Typography.Code className="max-w-full whitespace-normal wrap-anywhere">
                                        {path}
                                    </Typography.Code>
                                    <Typography.Paragraph size="xs" color="muted">
                                        {valueType(value)} · {sources[origin]}
                                    </Typography.Paragraph>
                                </dt>
                                <dd className="min-w-0">
                                    <Typography.Paragraph
                                        size="sm"
                                        className="max-h-56 overflow-auto whitespace-pre-wrap wrap-anywhere"
                                    >
                                        {typeof value === 'string' && value.length
                                            ? value
                                            : JSON.stringify(value, null, 2)}
                                    </Typography.Paragraph>
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
            </section>
            {globals.length > 0 && (
                <section className="grid min-w-0 gap-2">
                    <Typography.Heading level={3}>Globais do Laravel</Typography.Heading>
                    <Typography.Paragraph size="sm" color="muted">
                        O Laravel fornece estes campos ao modelo e aos seus componentes.
                    </Typography.Paragraph>
                    <ul className="flex flex-wrap gap-2">
                        {globals.map((name) => (
                            <li key={name}>
                                <Typography.Code>{name}</Typography.Code>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <section className="grid min-w-0 gap-2">
                <Typography.Heading level={3}>Envelope</Typography.Heading>
                <dl className="grid min-w-0 gap-2">
                    <EnvelopeField label="Assunto" value={preview.subject} />
                    <EnvelopeField label="De" value={preview.sender} />
                    <EnvelopeField label="Para" value={preview.to.join(', ') || 'Definido no envio'} />
                    <EnvelopeField label="CC" value={preview.cc.join(', ')} />
                    <EnvelopeField label="CCO" value={preview.bcc.join(', ')} />
                    <EnvelopeField label="Responder a" value={preview.replyTo.join(', ')} />
                </dl>
            </section>
        </div>
    );
}
