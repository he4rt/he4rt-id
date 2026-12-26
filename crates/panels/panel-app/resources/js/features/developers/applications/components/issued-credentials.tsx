import { router, usePage } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { Credentials, Application } from '../types';
import { focusApplication } from '../focus-application';
import { CopyValue } from '../../../../components/copy-value';

function isCredentials(value: unknown): value is Credentials {
    return (
        !!value &&
        typeof value === 'object' &&
        'clientId' in value &&
        typeof value.clientId === 'string' &&
        'secret' in value &&
        typeof value.secret === 'string'
    );
}

function dismiss() {
    router.flash('credentials', null);
}

function IssuedSecret({ credentials, app }: { credentials: Credentials; app?: Application }) {
    const [revealed, setRevealed] = useState(false);
    const region = useRef<HTMLElement>(null);

    function acknowledge() {
        dismiss();
        requestAnimationFrame(() => focusApplication(credentials.clientId));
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
                {app && (
                    <Typography.Paragraph weight="semibold" className="wrap-anywhere">
                        {app.name} · {app.environment === 'production' ? 'Produção' : 'Teste'}
                    </Typography.Paragraph>
                )}
                <Typography.Paragraph size="sm" color="muted">
                    O segredo só aparece agora. Guarde-o no servidor antes de sair ou atualizar a página. Se perder o
                    valor, será preciso gerar outro.
                </Typography.Paragraph>
                <CopyValue id="client-id" label="Client ID" value={credentials.clientId} />
                <CopyValue id="client-secret" label="Client secret" value={credentials.secret} masked={!revealed}>
                    <Button
                        variant="ghost"
                        className="min-h-11"
                        aria-controls="client-secret"
                        aria-expanded={revealed}
                        onPress={() => setRevealed(!revealed)}
                    >
                        {revealed ? 'Ocultar' : 'Mostrar'}
                    </Button>
                </CopyValue>
                <Button variant="secondary" className="min-h-11 self-start" onPress={acknowledge}>
                    Já salvei
                </Button>
            </Card>
        </section>
    );
}

export function IssuedCredentials({ applications }: { applications: Application[] }) {
    const { credentials } = usePage().flash;
    return isCredentials(credentials) ? (
        <IssuedSecret
            key={credentials.clientId}
            credentials={credentials}
            app={applications.find((app) => app.clientId === credentials.clientId)}
        />
    ) : null;
}
