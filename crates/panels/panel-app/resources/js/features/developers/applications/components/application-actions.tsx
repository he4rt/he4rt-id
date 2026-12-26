import { KeyRound } from 'lucide-react';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { environmentLabels } from '../labels';
import type { Application } from '../types';
import { urls } from '../urls';

export function ApplicationActions({ app }: { app: Application }) {
    const target = app.name + ' em ' + environmentLabels[app.environment];
    return (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <ConfirmVisit
                trigger={
                    <Button variant="secondary" className="min-h-11">
                        <KeyRound aria-hidden="true" className="size-4" />
                        Trocar segredo
                    </Button>
                }
                title={'Trocar o segredo de ' + target + '?'}
                description="O segredo atual deixará de funcionar e as autorizações anteriores serão removidas. Atualize o servidor com o novo segredo antes de testar novamente."
                confirmLabel="Trocar segredo"
                action={urls.rotate(app.id)}
                method="post"
                data={{ confirmed: 1 }}
            />
            <ConfirmVisit
                trigger={
                    <Button variant="ghost" className="min-h-11 text-danger">
                        Desativar
                    </Button>
                }
                title={'Desativar ' + target + '?'}
                description="Os logins serão bloqueados e os acessos concedidos serão retirados. O endereço de retorno continuará reservado e este cadastro não poderá ser reativado."
                confirmLabel="Desativar aplicação"
                destructive
                action={urls.disable(app.id)}
                method="delete"
                data={{ confirmed: 1 }}
            />
        </div>
    );
}
