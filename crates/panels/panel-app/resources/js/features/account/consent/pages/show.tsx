import { StatusAlert } from '@/components/feedback/status-alert';
import { Typography } from '@/components/ui/typography';
import { ConsentDetails, consentText } from '../../../../components/consent-details';
import { AccountLayout } from '../../../../layouts/account-layout';
import { Decision } from '../components/decision';
import type { Confirmation } from '../types';

export default function Show({
    application,
    destination,
    email,
    tx,
    reauth,
    sandbox,
    shared,
    emailWithheld,
}: Confirmation) {
    const request = consentText(application, shared);
    return (
        <AccountLayout
            title={reauth ? 'Confirme sua identidade' : request.title}
            description={
                reauth
                    ? application + ' pediu uma autenticação recente. Entre novamente com a mesma conta.'
                    : request.description
            }
        >
            {sandbox && (
                <StatusAlert status="warning" title="Aplicação de teste" className="mb-4">
                    Este app está em desenvolvimento e não passou pela revisão da He4rt. Continue somente se você
                    conhece quem o criou.
                </StatusAlert>
            )}
            <ConsentDetails email={email} destination={destination} shared={shared} />
            {emailWithheld && (
                <Typography.Paragraph size="sm" color="muted" className="-mt-2 mb-6">
                    O app também pediu seu e-mail, mas um app de teste só recebe o e-mail de quem o criou.
                </Typography.Paragraph>
            )}
            <Decision tx={tx} accept={reauth ? 'reauth' : 'allow'} />
        </AccountLayout>
    );
}
