import { router } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { Credentials, Application } from '../types';
import { useCredentials } from '../hooks/use-credentials';
import { environmentLabels } from '../labels';
import { CopyValue } from '../../../../components/copy-value';
import { GuideLink } from '../../../../components/guide-link';
import { urls } from '../urls';

function dismiss() {
    router.flash('credentials', null);
}

function IssuedSecret({ credentials, app }: { credentials: Credentials; app: Application }) {
    const [revealed, setRevealed] = useState(false);
    const region = useRef<HTMLElement>(null);

    function acknowledge() {
        dismiss();
        requestAnimationFrame(() => document.getElementById('application')?.focus());
    }

    useEffect(() => {
        // A confirmação da troca devolve o foco ao botão depois da animação de saída.
        let frame: number;
        function focusCredentials() {
            frame = requestAnimationFrame(
                document.querySelector('[role="alertdialog"]') ? focusCredentials : () => region.current?.focus(),
            );
        }
        focusCredentials();
        const stop = router.on('start', () => setRevealed(false));
        window.addEventListener('pagehide', dismiss);
        return () => {
            cancelAnimationFrame(frame);
            stop();
            window.removeEventListener('pagehide', dismiss);
        };
    }, [credentials]);

    return (
        <section
            ref={region}
            tabIndex={-1}
            aria-label="Credenciais emitidas"
            className="mb-6 scroll-mt-4 rounded-2xl outline-offset-4 outline-accent"
        >
            <Card className="min-w-0 gap-4 border border-accent/40 bg-accent/5 p-5 shadow-none">
                <Typography.Heading level={2} className="flex items-center gap-2">
                    <KeyRound className="size-5 shrink-0 text-accent" aria-hidden="true" />
                    Salve suas credenciais
                </Typography.Heading>
                <Typography.Paragraph weight="semibold" className="wrap-anywhere">
                    {app.name} · {environmentLabels[app.environment]}
                </Typography.Paragraph>
                <Typography.Paragraph size="sm" color="muted">
                    O segredo só aparece agora. Guarde-o no servidor antes de sair ou atualizar a página. Se perder o
                    valor, será preciso gerar outro.
                </Typography.Paragraph>
                <CopyValue id="client-id" label="Client ID" value={credentials.clientId} />
                <CopyValue id="client-secret" label="Client secret" value={credentials.secret} masked={!revealed}>
                    <Button
                        variant="ghost"
                        className="button-inset min-h-11"
                        aria-controls="client-secret"
                        aria-expanded={revealed}
                        onPress={() => setRevealed(!revealed)}
                    >
                        {revealed ? 'Ocultar' : 'Mostrar'}
                    </Button>
                </CopyValue>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Button variant="secondary" className="min-h-11 self-start" onPress={acknowledge}>
                        Já salvei
                    </Button>
                    <GuideLink href={urls.credentialsGuide()}>Guardar o segredo no servidor</GuideLink>
                </div>
            </Card>
        </section>
    );
}

export function IssuedCredentials({ app }: { app: Application }) {
    const credentials = useCredentials();
    return credentials?.clientId === app.clientId ? <IssuedSecret credentials={credentials} app={app} /> : null;
}
