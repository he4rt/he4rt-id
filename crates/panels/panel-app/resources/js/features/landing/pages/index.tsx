import { buttonVariants } from '@/components/ui/button';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

import { AccountLayout } from '../../../layouts/account-layout';
import { panelUrls } from '../../../lib/urls';
import type { LandingPage } from '../types';

export default function Landing({ signedIn, flags: { registrationEnabled } }: LandingPage) {
    const guestDescription = registrationEnabled
        ? 'Entre para acessar seu painel ou crie uma conta para começar.'
        : 'Entre para acessar seu painel.';
    return (
        <AccountLayout
            title="Boas-vindas"
            description={signedIn ? 'Sua sessão está ativa. Continue para o painel da sua conta.' : guestDescription}
        >
            <div className="flex flex-col gap-3">
                <Link
                    prefetch
                    href={signedIn ? panelUrls.home() : panelUrls.login()}
                    className={buttonVariants({ fullWidth: true, size: 'lg' })}
                >
                    {signedIn ? 'Abrir painel' : 'Entrar'} <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
                {!signedIn && registrationEnabled && (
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
