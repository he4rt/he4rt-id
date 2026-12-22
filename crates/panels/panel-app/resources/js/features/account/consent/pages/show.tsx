import { Typography } from '@/components/ui/typography';
import { AccountLayout } from '../../../../layouts/account-layout';
import { Decision } from '../components/decision';
import type { Confirmation } from '../types';

export default function Show({ application, destination, email, tx, reauth }: Confirmation) {
    return (
        <AccountLayout
            title={reauth ? 'Confirme sua identidade' : 'Entrar em ' + application + '?'}
            description={
                reauth
                    ? application + ' pediu uma autenticação recente. Entre novamente com a mesma conta.'
                    : 'A aplicação receberá o mesmo identificador que as outras aplicações conectadas. Isso permite reconhecer sua conta entre elas. Seu e-mail, senha e permissões ficam fora do compartilhamento.'
            }
        >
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
                    <dd className="wrap-anywhere font-semibold">{destination}</dd>
                </div>
            </dl>
            <Decision tx={tx} reauth={reauth} />
        </AccountLayout>
    );
}
