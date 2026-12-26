import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import { Eyebrow } from '../../../../components/eyebrow';
import { ProgramLayout } from '../components/program-layout';
import type { ProgramPage } from '../types';
import { urls } from '../urls';

export default function Studio({ product, member, notice, demonstration }: ProgramPage) {
    return (
        <ProgramLayout product={product} member={member} notice={notice} demonstration={demonstration}>
            <section className="mx-auto max-w-3xl py-6">
                <Link
                    href={urls.show(product)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-muted focus-visible:outline-2 focus-visible:outline-focus"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" /> Voltar à trilha
                </Link>
                <div className="mt-6 mb-6 grid gap-2">
                    <Eyebrow>Material exclusivo</Eyebrow>
                    <Typography.Heading level={1}>Sala de instrutores</Typography.Heading>
                </div>
                <Card className="gap-3 border border-border p-5 shadow-none sm:p-6">
                    <Typography.Heading level={2}>Roteiro da aula 01</Typography.Heading>
                    <Typography.Paragraph size="sm" color="muted">
                        Desafio da turma
                    </Typography.Paragraph>
                    <Typography.Heading level={3}>Desenhe uma API para a programação da He4rt Conf.</Typography.Heading>
                    <ol className="grid list-decimal gap-3 pl-5">
                        <li>Reserve 5 minutos para definir quais dados uma palestra precisa expor.</li>
                        <li>Divida a turma em duplas e peça a cada uma um exemplo de resposta JSON.</li>
                        <li>Compare o que as duplas retornam para uma palestra que não existe.</li>
                    </ol>
                </Card>
            </section>
        </ProgramLayout>
    );
}
