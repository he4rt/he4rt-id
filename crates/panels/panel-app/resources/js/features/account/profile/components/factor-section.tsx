import { Link } from '@inertiajs/react';
import { StatusBadge } from '@/components/data-display/status-badge';
import { FormSection } from '@/components/forms/form-section';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button, buttonVariants } from '@/components/ui/button';
import { profileUrls } from '../urls';

const factors = {
    passkey: {
        title: 'Chave de acesso',
        enrolled: 'Chave cadastrada',
        enroll: 'Cadastrar chave de acesso',
        remove: 'Remover chave',
        question: 'Remover a chave de acesso?',
        effect: 'Esta chave deixa de funcionar no He4rt ID.',
    },
    authenticator: {
        title: 'Aplicativo autenticador',
        enrolled: 'Aplicativo configurado',
        enroll: 'Configurar autenticador',
        remove: 'Remover autenticador',
        question: 'Remover o autenticador?',
        effect: 'Os códigos gerados pelo aplicativo atual deixam de funcionar.',
    },
};

type FactorSectionProps = {
    factor: keyof typeof factors;
    description: string;
    enrolled: boolean;
    enrollUrl: string;
    /** Absent where factors cannot be removed. */
    management?: { recentProof: boolean; only: boolean };
};

export function FactorSection({ factor, description, enrolled, enrollUrl, management }: FactorSectionProps) {
    const copy = factors[factor];
    return (
        <FormSection title={copy.title} description={description}>
            {enrolled ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <StatusBadge status="success">{copy.enrolled}</StatusBadge>
                    {management?.recentProof && (
                        <ConfirmVisit
                            method="delete"
                            action={profileUrls.factor(factor)}
                            title={copy.question}
                            description={
                                management.only
                                    ? `${copy.effect} Este é seu único método, então seus códigos de recuperação também serão apagados e você vai cadastrar outro método em seguida.`
                                    : `${copy.effect} Você continua entrando com o outro método cadastrado.`
                            }
                            trigger={
                                <Button variant="secondary" className="min-h-11 w-full sm:w-auto">
                                    {copy.remove}
                                </Button>
                            }
                            confirmLabel={copy.remove}
                            destructive
                        />
                    )}
                    {management && !management.recentProof && <ConfirmIdentity />}
                </div>
            ) : (
                <Link
                    href={enrollUrl}
                    prefetch
                    className={buttonVariants({ variant: 'secondary', className: 'min-h-11 w-full sm:w-auto' })}
                >
                    {copy.enroll}
                </Link>
            )}
        </FormSection>
    );
}

/** Credentials only change within ten minutes of a second factor. */
export function ConfirmIdentity() {
    return (
        <Link
            href={profileUrls.enroll()}
            prefetch
            className={buttonVariants({ variant: 'secondary', className: 'min-h-11 w-full sm:w-auto' })}
        >
            Confirmar identidade para alterar
        </Link>
    );
}
