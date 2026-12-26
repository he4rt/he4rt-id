import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { agentPrompt } from '../../../lib/agent-prompt';

type AgentInviteProps = { issuer: string; label: string; href: string };

export function AgentInvite({ issuer, label, href }: AgentInviteProps) {
    return (
        <section className="grid min-w-0 items-center gap-8 border-t border-border py-14 md:grid-cols-2 md:gap-12 lg:py-20">
            <div className="min-w-0">
                <Typography.Heading level={2} className="ds-display">
                    Leve o prompt para a sua LLM
                </Typography.Heading>
                <Typography.Paragraph color="muted" className="mt-5 max-w-[58ch] text-pretty">
                    Crie sua conta, copie o prompt e cole no agente que você já usa. Ele lê os guias, prepara o cadastro
                    e escreve a integração. Você confere e guarda o segredo.
                </Typography.Paragraph>
                <Link href={href} className={buttonVariants({ size: 'lg', className: 'mt-7 min-h-12' })}>
                    {label} <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
            </div>
            <Card className="min-w-0 border border-accent/25 p-4 sm:p-5">
                <Typography.Code className="block bg-transparent p-0 text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere text-muted">
                    {agentPrompt(issuer)}
                </Typography.Code>
            </Card>
        </section>
    );
}
