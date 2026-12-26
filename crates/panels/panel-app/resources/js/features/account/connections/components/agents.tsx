import { Bot } from 'lucide-react';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { AgentConnection } from '../types';
import { urls } from '../urls';

export function Agents({ agents }: { agents: AgentConnection[] }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading
                level={2}
                id="agentes"
                tabIndex={-1}
                className="flex scroll-mt-6 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
                <Bot className="size-5 shrink-0 text-accent" aria-hidden="true" />
                {agents.length ? 'Agentes conectados' : 'Conecte seu agente via MCP'}
            </Typography.Heading>
            {agents.length === 0 ? (
                <Typography.Paragraph size="sm" color="muted">
                    Use o Codex ou outro agente de IA para consultar suas conexões e gerenciar seus apps. Você escolhe
                    as permissões ao conectar.
                </Typography.Paragraph>
            ) : (
                <ul className="divide-y divide-border">
                    {agents.map((agent) => (
                        <li className="flex flex-wrap items-center gap-3 py-3" key={agent.id}>
                            <div className="grid min-w-0 flex-1 basis-56 gap-1">
                                <Typography.Heading level={3} className="wrap-anywhere">
                                    <bdi>{agent.agent}</bdi> · #{agent.id}
                                </Typography.Heading>
                                <Typography.Paragraph size="sm" color="muted" className="wrap-anywhere">
                                    {agent.destination}
                                </Typography.Paragraph>
                                <Typography.Paragraph size="sm">
                                    Consulta de conta, conexões e apps
                                    {agent.editApps && ' · Edição e publicação de páginas'}
                                    {agent.revokeConnections && ' · Retirada de acesso'}
                                </Typography.Paragraph>
                            </div>
                            <ConfirmVisit
                                method="delete"
                                action={urls.revokeAgent(agent.id)}
                                title="Desconectar agente?"
                                description={`O agente “${agent.agent}” (#${agent.id}) perderá o acesso à sua conta imediatamente.`}
                                destructive
                                trigger={
                                    <Button variant="danger-soft" className="min-h-11 w-full sm:w-auto">
                                        Desconectar agente
                                        <span className="sr-only">{` ${agent.agent}, #${agent.id}`}</span>
                                    </Button>
                                }
                                confirmLabel="Desconectar"
                            />
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}
