import { Link } from '@inertiajs/react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Link as NativeLink } from '@/components/ui/link';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { CopyValue } from '../../../../components/copy-value';
import { GuideLink } from '../../../../components/guide-link';
import { PublicLayout } from '../../../../layouts/public-layout';
import { panelUrls } from '../../../../lib/urls';
import type { GuidePage } from '../types';

const steps = [
    { marker: '01', title: 'Cadastre seu app', description: 'Informe o nome e a URL de retorno.' },
    {
        marker: '02',
        title: 'Guarde as credenciais',
        description: 'Salve o segredo no backend. No ambiente de teste, o login já funciona.',
    },
    {
        marker: '03',
        title: 'Teste a conexão',
        description: 'Entre pelo seu app e autorize o acesso à sua identidade.',
    },
];

export default function Guide({ signedIn, issuer }: GuidePage) {
    const configuration = {
        issuer,
        scope: 'openid',
        response_type: 'code',
        code_challenge_method: 'S256',
        token_endpoint_auth_method: 'client_secret_basic',
    };
    return (
        <PublicLayout
            eyebrow="He4rt Developers"
            title="Login He4rt"
            highlight="no seu app."
            description="Conecte seu backend com OpenID Connect. A He4rt cuida do login e você define as permissões."
            actions={
                <>
                    <Link
                        href={panelUrls.developers()}
                        className={buttonVariants({ size: 'lg', className: 'min-h-12' })}
                        data-testid="developers-start"
                    >
                        {signedIn ? 'Abrir minhas aplicações' : 'Entrar com He4rt ID'}
                        <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                    <NativeLink
                        href={panelUrls.docs()}
                        className={buttonVariants({ variant: 'outline', size: 'lg', className: 'min-h-12' })}
                    >
                        <BookOpen aria-hidden="true" className="size-4" />
                        Documentação
                    </NativeLink>
                </>
            }
            aside={
                <Card className="min-w-0 border border-accent/25 p-4 sm:p-5">
                    <CopyValue label="oidc.json" value={JSON.stringify(configuration, null, 2)} />
                    <GuideLink href={panelUrls.firstLogin()}>Fazer o primeiro login</GuideLink>
                </Card>
            }
        >
            <Typography.Heading level={2}>Como integrar</Typography.Heading>
            <ol className="mt-4 grid divide-y divide-border rounded-2xl border border-border bg-surface px-5 md:grid-cols-3 md:divide-x md:divide-y-0 md:px-0 md:py-6">
                {steps.map(({ marker, title, description }) => (
                    <li key={marker} className="min-w-0 py-5 md:px-6 md:py-0">
                        <span className="text-sm font-semibold text-accent tabular-nums">{marker}</span>
                        <Typography.Heading level={3} className="mt-1">
                            {title}
                        </Typography.Heading>
                        <Typography.Paragraph size="sm" color="muted" className="mt-1">
                            {description}
                        </Typography.Paragraph>
                    </li>
                ))}
            </ol>
        </PublicLayout>
    );
}
