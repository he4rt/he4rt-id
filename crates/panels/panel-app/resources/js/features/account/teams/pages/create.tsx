import { Link } from '@inertiajs/react';
import { Link as NativeLink } from '@/components/ui/link';
import { LogoutForm } from '../../../../components/logout-form';
import { AccountLayout } from '../../../../layouts/account-layout';
import type { AccountPage } from '../../../../lib/types';
import { panelUrls } from '../../../../lib/urls';
import { TeamForm } from '../components/team-form';

export default function CreateTeam({ account }: AccountPage) {
    return (
        <AccountLayout
            title={account.currentTeam ? 'Criar equipe' : 'Crie sua primeira equipe'}
            description="Escolha como sua equipe vai aparecer no painel. Você poderá adicionar membros e editar esses dados depois."
            footer={
                account.currentTeam ? (
                    <Link href={panelUrls.home()} prefetch className="text-accent hover:underline">
                        Voltar ao painel
                    </Link>
                ) : (
                    <div className="flex items-center justify-between gap-3">
                        <LogoutForm />
                        {account.canAdmin && <NativeLink href={panelUrls.admin()}>Administração</NativeLink>}
                    </div>
                )
            }
        >
            <TeamForm />
        </AccountLayout>
    );
}
