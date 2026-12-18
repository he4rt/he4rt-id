import { Card, buttonVariants } from '@heroui/react';
import { Link } from '@inertiajs/react';
import { ArrowLeft, Flag, Users } from 'lucide-react';
import { homeUrls } from '../urls';
import type { HomeProps } from '../types';

export default function Home({ accounts, name }: HomeProps) {
    return (
        <main className="mx-auto min-h-dvh max-w-4xl px-6 py-10">
            <a className={buttonVariants({ variant: 'ghost' })} href={homeUrls.panel()}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Voltar ao painel
            </a>
            <p className="mt-10 truncate text-sm text-muted" title={name}>
                {name}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Administração</h1>
            <Card className="mt-6 gap-3 border border-border p-6 shadow-none">
                <Card.Header className="flex-row items-center gap-2">
                    <Users aria-hidden="true" className="size-5 text-accent" />
                    <Card.Title>Contas cadastradas</Card.Title>
                </Card.Header>
                <Card.Content className="text-3xl font-semibold tabular-nums">
                    {accounts.toLocaleString('pt-BR')}
                </Card.Content>
            </Card>
            <Link
                prefetch
                href={homeUrls.featureFlags()}
                className={buttonVariants({ variant: 'secondary', className: 'mt-6' })}
            >
                <Flag className="size-4" aria-hidden="true" />
                Gerenciar feature flags
            </Link>
        </main>
    );
}
