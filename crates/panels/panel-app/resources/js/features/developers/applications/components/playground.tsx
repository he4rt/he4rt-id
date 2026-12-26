import { ExternalLink, FlaskConical } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { Button } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { authorizationRequest } from '../playground';
import type { Application } from '../types';
import { CopyValue } from '../../../../components/copy-value';
import { GuideLink } from '../../../../components/guide-link';
import { urls } from '../urls';

export function Playground({ issuer, app, close }: { issuer: string; app: Application; close: () => void }) {
    const [request, setRequest] = useState<Awaited<ReturnType<typeof authorizationRequest>>>();
    const [pending, setPending] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        function clear() {
            setRequest(undefined);
        }
        window.addEventListener('pagehide', clear);
        return () => window.removeEventListener('pagehide', clear);
    }, []);

    async function generate() {
        if (pending) return;
        setPending(true);
        setFailed(false);
        try {
            setRequest(await authorizationRequest(issuer, app));
        } catch {
            setRequest(undefined);
            setFailed(true);
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="grid min-w-0 gap-4 border-t border-border pt-4">
            <Typography.Heading level={3} className="flex items-center gap-2">
                <FlaskConical className="size-4 text-accent" aria-hidden="true" />
                Testar autorização
            </Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                Gere um pedido OpenID Connect com PKCE S256. Se abrir o link, a aplicação receberá o retorno real e
                poderá recusar o state criado aqui. Em um login real, inicie a operação no seu backend e guarde state,
                nonce e verificador na sessão.
            </Typography.Paragraph>
            <GuideLink href={urls.stateGuide()}>Entender o state do teste</GuideLink>
            <div className="flex flex-wrap gap-2">
                <Button variant="secondary" className="min-h-11" isDisabled={pending} onPress={generate}>
                    Gerar URL de teste
                </Button>
                <Button variant="ghost" className="min-h-11" onPress={close}>
                    Fechar teste
                </Button>
            </div>
            {failed && (
                <StatusAlert status="danger">
                    Não foi possível criar a URL. Verifique a conexão HTTPS e tente novamente.
                </StatusAlert>
            )}
            {request && (
                <>
                    <CopyValue label="URL de autorização" id="authorization-url" value={request.url} />
                    <CopyValue label="state" id="state" value={request.state} />
                    <CopyValue label="nonce" id="nonce" value={request.nonce} />
                    <CopyValue label="code_verifier" id="code-verifier" value={request.verifier} />
                    <Typography.Paragraph size="sm" color="muted">
                        O verificador fica apenas nesta tela. Use-o no backend para concluir o teste. Ao fechar, os
                        valores serão descartados.
                    </Typography.Paragraph>
                    <Link
                        href={request.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-2 self-start text-sm"
                    >
                        Abrir autorização em nova aba <ExternalLink aria-hidden="true" className="size-4" />
                    </Link>
                    <GuideLink href={urls.testGuide()}>Testar o login pelo app</GuideLink>
                </>
            )}
        </div>
    );
}
