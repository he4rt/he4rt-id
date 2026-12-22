import { router } from '@inertiajs/react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { SigningKey as KeyInfo } from '../types';
import { urls } from '../urls';

export function SigningKey({ active }: { active: KeyInfo | null }) {
    const [pending, setPending] = useState(false);
    function refresh() {
        if (pending) return;
        router.visit(urls.section('keys'), {
            only: ['section', 'status'],
            preserveState: true,
            preserveScroll: true,
            onStart: () => setPending(true),
            onFinish: () => setPending(false),
        });
    }

    return (
        <Card className="min-w-0 gap-5 border border-border p-5 shadow-none sm:p-7">
            <Card.Header className="flex-row flex-wrap items-center justify-between gap-3">
                <Typography.Heading level={2} className="flex items-center gap-2">
                    <KeyRound aria-hidden="true" className="size-5 text-accent" /> Chave de assinatura
                </Typography.Heading>
                <Button variant="outline" className="min-h-11" onPress={refresh} isDisabled={pending}>
                    <RefreshCw aria-hidden="true" className="size-4" /> Atualizar
                </Button>
            </Card.Header>
            {active ? (
                <>
                    <dl className="grid min-w-0 grid-cols-2 gap-4 rounded-xl bg-background p-5 text-sm lg:grid-cols-4">
                        <div className="col-span-2 min-w-0">
                            <dt className="text-muted">Identificador ativo</dt>
                            <dd className="mt-1 font-mono wrap-anywhere">{active.kid}</dd>
                        </div>
                        <div>
                            <dt className="text-muted">Chaves públicas</dt>
                            <dd className="mt-1">{active.keys}</dd>
                        </div>
                        <div>
                            <dt className="text-muted">Réplicas de UserInfo</dt>
                            <dd className="mt-1">{active.replicas}</dd>
                        </div>
                    </dl>
                    <Card.Footer className="flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                        <Typography.Paragraph color="muted" size="sm" className="max-w-prose">
                            A troca muda a assinatura dos próximos tokens em todas as aplicações. A chave pública
                            anterior permanece disponível por 15 minutos.
                        </Typography.Paragraph>
                        <ConfirmVisit
                            trigger={
                                <Button isDisabled={pending} className="min-h-11 shrink-0">
                                    Trocar chave
                                </Button>
                            }
                            title="Trocar a chave de assinatura?"
                            description={
                                'O emissor publicará uma nova chave para todas as aplicações. A operação ficará na auditoria.\n\nChave atual\n' +
                                active.kid
                            }
                            method="post"
                            action={urls.rotate()}
                            data={{ confirmed: 1, kid: active.kid }}
                            confirmLabel="Confirmar troca"
                        />
                    </Card.Footer>
                </>
            ) : (
                <StatusAlert status="warning">
                    O emissor está indisponível. Atualize esta seção para conferir a chave antes da troca.
                </StatusAlert>
            )}
        </Card>
    );
}
