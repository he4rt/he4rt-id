import { Typography } from '@/components/ui/typography';

export function consentText(application: string) {
    return {
        title: 'Entrar em ' + application + '?',
        description:
            'A aplicação receberá o mesmo identificador que as outras aplicações conectadas. Isso permite reconhecer sua conta entre elas. Seu e-mail, senha e permissões ficam fora do compartilhamento.',
    };
}

export function ConsentDetails({ email, destination }: { email: string; destination: string }) {
    return (
        <dl className="mb-6 grid gap-3 rounded-lg border border-border p-4">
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
    );
}
