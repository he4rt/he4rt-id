import { Bot } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { CopyValue } from '../../../../components/copy-value';
import { agentPrompt } from '../../../../lib/agent-prompt';

export function AgentPrompt({ issuer }: { issuer: string }) {
    return (
        <Card className="min-w-0 gap-3 border border-border p-5 shadow-none sm:p-6">
            <Typography.Heading level={2} className="flex items-center gap-2">
                <Bot className="size-5 text-accent" aria-hidden="true" /> Integre com sua LLM
            </Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                Abra seu projeto no agente que você já usa e cole este prompt. Você confere o cadastro e guarda o
                segredo.
            </Typography.Paragraph>
            <CopyValue label="prompt" value={agentPrompt(issuer)} />
        </Card>
    );
}
