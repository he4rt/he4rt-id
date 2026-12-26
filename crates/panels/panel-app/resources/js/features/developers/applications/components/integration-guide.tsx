import { BookOpen } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Disclosure } from '@/components/ui/disclosure';
import { Typography } from '@/components/ui/typography';
import type { Application } from '../types';
import { urls } from '../urls';
import { CallbackCheck } from './callback-check';
import { CopyValue } from '../../../../components/copy-value';
import { DisclosureHeading } from '../../../../components/disclosure-heading';
import { GuideLink } from '../../../../components/guide-link';

export function IntegrationGuide({ issuer }: { issuer: string }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading level={2} className="flex items-center gap-2">
                <BookOpen className="size-5 text-accent" aria-hidden="true" /> Como integrar
            </Typography.Heading>
            <CopyValue value={issuer} label="Emissor" />
            <Disclosure>
                <DisclosureHeading>Guia OpenID Connect</DisclosureHeading>
                <Disclosure.Content>
                    <Disclosure.Body className="min-w-0 p-3 pb-0">
                        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted marker:text-accent">
                            <li>
                                Cadastre uma aplicação por ambiente e guarde o segredo no backend. O ambiente de teste
                                funciona na hora. Produção passa por aprovação.
                            </li>
                            <li>
                                Use a configuração da aplicação com uma biblioteca OpenID Connect. Gere state, nonce e
                                um par PKCE S256 a cada tentativa.
                                <div>
                                    <GuideLink href={urls.authorizationGuide()}>Montar o pedido</GuideLink>
                                </div>
                            </li>
                            <li>
                                No retorno, confira o state e trate uma eventual recusa.
                                <div>
                                    <GuideLink href={urls.responseGuide()}>Tratar o retorno</GuideLink>
                                </div>
                            </li>
                            <li>
                                Troque o código no servidor com o verificador e autenticação Basic.
                                <div>
                                    <GuideLink href={urls.tokenGuide()}>Trocar o código</GuideLink>
                                </div>
                            </li>
                            <li>
                                Valide o ID token com a biblioteca, incluindo emissor, assinatura, audiência, validade e
                                nonce. Vincule a conta por emissor e sub. As permissões ficam no seu projeto.
                                <div>
                                    <GuideLink href={urls.identityGuide()}>Validar a identidade do membro</GuideLink>
                                </div>
                            </li>
                        </ol>
                        <GuideLink href={urls.discovery(issuer)}>Metadados OIDC (JSON)</GuideLink>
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
            <DisclosureHeading>Configuração do cliente</DisclosureHeading>
            <Disclosure.Content>
                <Disclosure.Body className="min-w-0 pb-3">
                    <CopyValue label="oidc.json" value={JSON.stringify(config, null, 2)} />
                    <Typography.Paragraph size="sm" color="muted" className="mt-2">
                        Adicione o segredo no servidor usando uma variável de ambiente.
                    </Typography.Paragraph>
                    <GuideLink href={urls.libraryGuide()}>Configurar a biblioteca OIDC</GuideLink>
                    <CallbackCheck callback={app.callback} />
                </Disclosure.Body>
            </Disclosure.Content>
        </Disclosure>
    );
}
