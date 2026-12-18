import { buttonVariants } from '@heroui/react';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

import { AccountLayout } from '../../../layouts/account-layout';
import { panelUrls } from '../../../lib/urls';

export default function Landing({ signedIn }: { signedIn: boolean }) {
    return (
        <AccountLayout
            title="Boas-vindas"
            description={
                signedIn
                    ? 'Sua sessão está ativa. Continue para o painel da sua conta.'
                    : 'Entre para acessar seu painel ou crie uma conta para começar.'
            }
        >
            <div className="flex flex-col gap-3">
                <Link
                    prefetch
                    href={signedIn ? panelUrls.home() : panelUrls.login()}
                    className={buttonVariants({ fullWidth: true, size: 'lg' })}
                >
                    {signedIn ? 'Abrir painel' : 'Entrar'} <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                {!signedIn && (
                    <Link
                        prefetch
                        href={panelUrls.register()}
                        className={buttonVariants({ variant: 'secondary', fullWidth: true, size: 'lg' })}
                    >
                        Criar conta
                    </Link>
                )}
            </div>
        </AccountLayout>
    );
}
