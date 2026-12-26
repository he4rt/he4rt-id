import { router } from '@inertiajs/react';
import { useState } from 'react';
import { StatusBadge } from '@/components/data-display/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { ConfirmDialog } from '@/components/overlays/confirm-dialog';
import { Button } from '@/components/ui/button';
import { RecoveryCodes } from '../../../../components/recovery-codes';
import { postVerification, verificationError } from '../../../../lib/verification';
import { profileUrls } from '../urls';
import { ConfirmIdentity } from './factor-section';

type RecoverySectionProps = { remaining: number; recentProof: boolean };

export function RecoverySection({ remaining, recentProof }: RecoverySectionProps) {
    const [codes, setCodes] = useState<string[]>();
    const [error, setError] = useState<string>();
    const count = codes?.length ?? remaining;

    async function generate() {
        try {
            const issued = await postVerification<{ recoveryCodes: string[] }>(profileUrls.recoveryCodes(), {});
            setCodes(issued.recoveryCodes);
            router.flushAll();
        } catch (cause) {
            setError(verificationError(cause, 'Sua confirmação expirou. Atualize a página e confirme sua identidade.'));
            throw cause;
        }
    }

    return (
        <FormSection
            title="Códigos de recuperação"
            description="Use um código para entrar quando não puder usar o autenticador ou a chave de acesso. Cada um funciona uma vez."
        >
            <div className="grid gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusBadge status={count > 2 ? 'success' : 'warning'}>
                        {count === 0
                            ? 'Nenhum código disponível'
                            : count === 1
                              ? '1 código disponível'
                              : `${count} códigos disponíveis`}
                    </StatusBadge>
                    {recentProof ? (
                        <ConfirmDialog
                            title="Gerar novos códigos?"
                            description="Os códigos anteriores deixam de funcionar assim que os novos aparecerem."
                            confirmLabel="Gerar códigos"
                            onConfirm={generate}
                            errorMessage={error}
                            trigger={
                                <Button variant="secondary" className="min-h-11 w-full sm:w-auto">
                                    Gerar novos códigos
                                </Button>
                            }
                        />
                    ) : (
                        <ConfirmIdentity />
                    )}
                </div>
                {codes && <RecoveryCodes key={codes[0]} codes={codes} />}
            </div>
        </FormSection>
    );
}
