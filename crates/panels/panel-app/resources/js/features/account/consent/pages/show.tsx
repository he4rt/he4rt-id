import { StatusAlert } from '@/components/feedback/status-alert';
import { ConsentDetails, consentText } from '../../../../components/consent-details';
import { AccountLayout } from '../../../../layouts/account-layout';
import { Decision } from '../components/decision';
import type { Confirmation } from '../types';

export default function Show({ application, destination, email, tx, reauth, sandbox, shared }: Confirmation) {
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
            <Decision tx={tx} reauth={reauth} />
        </AccountLayout>
    );
}
