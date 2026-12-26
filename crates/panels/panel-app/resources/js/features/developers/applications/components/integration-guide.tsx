import { BookOpen, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import type { Application } from '../types';
import { urls } from '../urls';
import { CallbackCheck } from './callback-check';
import { CopyValue } from '../../../../components/copy-value';

export function IntegrationGuide({ issuer }: { issuer: string }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading level={2} className="flex items-center gap-2">
                <BookOpen className="size-5 text-accent" aria-hidden="true" /> Como integrar
            </Typography.Heading>
            <CopyValue value={issuer} label="Emissor" />
            <Disclosure>
                <Disclosure.Heading>
                    <Button slot="trigger" variant="ghost" className="min-h-11 w-full justify-between px-0">
                        Guia OpenID Connect <Disclosure.Indicator />
                    </Button>
                </Disclosure.Heading>
                <Disclosure.Content>
                    <Disclosure.Body className="min-w-0 py-3">
                        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted marker:text-accent">
                            <li>
                                Cadastre uma aplicação por ambiente. Guarde o segredo no backend e aguarde a aprovação.
                            </li>
                            <li>
                                Use a configuração da aplicação com uma biblioteca OpenID Connect. Gere state, nonce e
                                um par PKCE S256 a cada tentativa.
                            </li>
                            <li>
                                No retorno, confira o state e troque o código no servidor com o verificador e
                                autenticação Basic.
                            </li>
                            <li>
                                Valide o ID token com a biblioteca, incluindo emissor, assinatura, audiência, validade e
                                nonce. Vincule a conta por emissor e sub. As permissões ficam no seu projeto.
                            </li>
                        </ol>
                        <Link
                            href={urls.discovery(issuer)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm"
                        >
                            Metadados do emissor <ExternalLink className="size-4" aria-hidden="true" />
                        </Link>
                    </Disclosure.Body>
                </Disclosure.Content>
            </Disclosure>
        </Card>
    );
}

export function ClientSettings({ issuer, app }: { issuer: string; app: Application }) {
    const config = {
        issuer,
        client_id: app.clientId,
        redirect_uri: app.callback,
        response_type: 'code',
        scope: 'openid',
        code_challenge_method: 'S256',
        token_endpoint_auth_method: 'client_secret_basic',
    };
    return (
        <Disclosure>
            <Disclosure.Heading>
                <Button slot="trigger" variant="ghost" className="min-h-11 w-full justify-between px-0">
                    Configuração do cliente <Disclosure.Indicator />
                </Button>
            </Disclosure.Heading>
            <Disclosure.Content>
                <Disclosure.Body className="min-w-0 pb-3">
                    <CopyValue label="oidc.json" value={JSON.stringify(config, null, 2)} />
                    <Typography.Paragraph size="sm" color="muted" className="mt-2">
                        Adicione o segredo no servidor usando uma variável de ambiente.
                    </Typography.Paragraph>
                    <CallbackCheck callback={app.callback} />
                </Disclosure.Body>
            </Disclosure.Content>
        </Disclosure>
    );
}
