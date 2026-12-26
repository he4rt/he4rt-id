import { ArrowLeft, RotateCw } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';

export interface ErrorPageProps {
    home?: { href: string; label: string };
    error: {
        status: number;
        message: string;
    };
}

const messages: Record<number, { title: string; description: string }> = {
    400: {
        title: 'Este pedido expirou',
        description: 'O link pode ter vencido ou sido aberto em outro navegador. Volte ao início e tente novamente.',
    },
    403: {
        title: 'Você não tem acesso a esta página',
        description: 'Confira se entrou com a conta certa ou peça acesso a quem administra.',
    },
    404: {
        title: 'Página não encontrada',
        description: 'O endereço pode ter mudado ou ter sido digitado com erro.',
    },
    419: {
        title: 'Sua sessão expirou',
        description: 'Atualize a página e tente novamente.',
    },
    429: {
        title: 'Muitas tentativas',
        description: 'Aguarde um minuto antes de tentar novamente.',
    },
    503: {
        title: 'Voltamos em instantes',
        description: 'O serviço está em manutenção. Tente novamente em alguns minutos.',
    },
};

function explain(status: number) {
    if (messages[status]) return messages[status];
    return status >= 500
        ? {
              title: 'Algo falhou do nosso lado',
              description: 'Tente novamente em instantes. Se o erro continuar, avise a equipe.',
          }
        : { title: 'Não foi possível abrir esta página', description: 'Volte ao início e tente novamente.' };
}

export function ErrorPage({ error, home }: ErrorPageProps) {
    const { title, description } = explain(error.status);
    const retry = error.status >= 500 || error.status === 419 || error.status === 429;

    return (
        <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
            <div className="grid w-full max-w-md justify-items-start gap-3">
                <Typography.Paragraph size="sm" weight="semibold" className="text-accent tabular-nums">
                    Erro {error.status}
                </Typography.Paragraph>
                <Typography.Heading level={1} className="tracking-tight text-pretty">
                    {title}
                </Typography.Heading>
                <Typography.Paragraph color="muted" className="text-pretty">
                    {description}
                </Typography.Paragraph>
                <div className="mt-4 flex w-full flex-wrap gap-3">
                    {retry && (
                        <Button className="min-h-11 max-sm:w-full" onPress={() => window.location.reload()}>
                            <RotateCw className="size-4" aria-hidden="true" /> Tentar novamente
                        </Button>
                    )}
                    <Link
                        href={home?.href ?? '/'}
                        className={buttonVariants({
                            variant: retry ? 'secondary' : 'primary',
                            className: 'min-h-11 gap-2 no-underline max-sm:w-full',
                        })}
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" /> {home?.label ?? 'Voltar ao início'}
                    </Link>
                </div>
            </div>
        </main>
    );
}
