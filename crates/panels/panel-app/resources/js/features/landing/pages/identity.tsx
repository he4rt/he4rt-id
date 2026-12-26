import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { ProductLinks } from '../../../components/product-links';
import { PublicLayout } from '../../../layouts/public-layout';
import { panelUrls } from '../../../lib/urls';
import type { IdentityLandingPage } from '../types';

export default function Identity({ signedIn, flags: { registrationEnabled }, products }: IdentityLandingPage) {
    const main = signedIn
        ? { label: 'Abrir minha conta', href: panelUrls.home() }
        : registrationEnabled
          ? { label: 'Criar conta', href: panelUrls.register() }
          : { label: 'Entrar', href: panelUrls.login() };
    return (
        <PublicLayout
            eyebrow="Identidade He4rt"
            title="Uma conta."
            highlight="Toda a He4rt."
            description="Use o mesmo login para estudar, participar de eventos e criar aplicações na comunidade."
            actions={
                <>
                    <Link href={main.href} className={buttonVariants({ size: 'lg', className: 'min-h-12' })}>
                        {main.label} <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                    {!signedIn && registrationEnabled && (
                        <Link
                            href={panelUrls.login()}
                            className={buttonVariants({ variant: 'outline', size: 'lg', className: 'min-h-12' })}
                        >
                            Entrar
                        </Link>
                    )}
                </>
            }
            aside={
                <img
                    src={panelUrls.identityPass()}
                    alt=""
                    width="660"
                    height="500"
                    className="pointer-events-none mx-auto h-auto w-full max-w-sm md:max-w-none"
                />
            }
        >
            <ProductLinks products={products} />
        </PublicLayout>
    );
}
