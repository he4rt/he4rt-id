import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { PublicLayout } from '../../../layouts/public-layout';
import { panelUrls } from '../../../lib/urls';
import { AgentInvite } from '../components/agent-invite';
import { Motive } from '../components/motive';
import { Scene } from '../components/scene';
import type { IdentityPage } from '../types';

function buildLinks({ signedIn, flags: { registrationEnabled } }: IdentityPage) {
    if (signedIn) {
        return { href: panelUrls.developers(), start: 'Começar meu app', prompt: 'Copiar o prompt' };
    }
    if (registrationEnabled) {
        return {
            href: panelUrls.registerToBuild(),
            start: 'Criar conta e começar meu app',
            prompt: 'Criar conta e copiar o prompt',
        };
    }
    return {
        href: panelUrls.loginToBuild(),
        start: 'Entrar e começar meu app',
        prompt: 'Entrar e copiar o prompt',
    };
}

export default function Identity(props: IdentityPage) {
    const { signedIn, issuer, flags } = props;
    const build = buildLinks(props);
    return (
        <PublicLayout
            eyebrow="Identidade He4rt"
            title="Você faz o app."
            highlight="A He4rt faz o login."
            description={
                'Coloque "Entrar com He4rt ID" no seu projeto e chame a comunidade para testar. Ninguém precisa criar mais uma conta.'
            }
            actions={
                <>
                    <Link href={build.href} className={buttonVariants({ size: 'lg', className: 'min-h-12' })}>
                        {build.start} <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                    {!signedIn && flags.registrationEnabled && (
                        <Link
                            href={panelUrls.login()}
                            className={buttonVariants({ variant: 'outline', size: 'lg', className: 'min-h-12' })}
                        >
                            Entrar
                        </Link>
                    )}
                </>
            }
            aside={<Scene />}
        >
            <Motive />
            <AgentInvite issuer={issuer} label={build.prompt} href={build.href} />
        </PublicLayout>
    );
}
