import { ArrowRight, BookOpen, Clock, Mic, Presentation } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Typography } from '@/components/ui/typography';
import { Eyebrow } from '../../../../components/eyebrow';
import { programs } from '../catalog';
import type { ProgramPage } from '../types';
import { urls } from '../urls';
import { Artwork } from './artwork';

function Progress({ done, total, summary }: { done: number; total: number; summary: string }) {
    const label = `${done} de ${total} ${summary}`;
    return (
        <ProgressBar value={done} maxValue={total} aria-label={label} className="max-w-sm">
            <span className="text-sm text-muted">{label}</span>
            <ProgressBar.Output className="font-semibold text-accent tabular-nums" />
            <ProgressBar.Track>
                <ProgressBar.Fill />
            </ProgressBar.Track>
        </ProgressBar>
    );
}

export function Hero({ product, member }: Pick<ProgramPage, 'product' | 'member'>) {
    const program = programs[product];
    const academy = product === 'academy';
    const Count = academy ? BookOpen : Mic;
    const Description = academy ? Clock : Presentation;
    return (
        <section className="program-hero flex min-w-0 flex-col-reverse items-center overflow-hidden rounded-2xl border border-accent/25 sm:grid sm:grid-cols-[3fr_2fr] lg:grid-cols-[5fr_4fr]">
            <div className="w-full min-w-0 p-5 pt-2 sm:py-8 sm:pr-0 sm:pl-8 lg:py-12 lg:pl-12">
                <Eyebrow>{program.label}</Eyebrow>
                <Typography.Heading level={1} className="ds-hero-title mt-3 mb-4">
                    {program.title}
                </Typography.Heading>
                <Typography.Paragraph className="max-w-[43ch] text-pretty">{program.intro}</Typography.Paragraph>
                <div className="mt-4 mb-7 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-2">
                        <Count className="size-4" aria-hidden="true" /> {program.count}
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <Description className="size-4" aria-hidden="true" /> {program.description}
                    </span>
                </div>
                {member ? (
                    <Progress
                        done={member.selections.length}
                        total={program.entries.length}
                        summary={program.summary}
                    />
                ) : (
                    <div className="flex flex-col gap-x-5 gap-y-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <Link
                            href={urls.login(product)}
                            data-testid="login"
                            className={buttonVariants({ size: 'lg', className: 'min-h-12 gap-2 no-underline' })}
                        >
                            Entrar com He4rt ID <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                        <Link
                            href={urls.login(product, { prompt: 'none' })}
                            data-testid="silent"
                            className="min-h-11 justify-center text-sm font-semibold text-muted"
                        >
                            Usar sessão existente
                        </Link>
                    </div>
                )}
            </div>
            <Artwork product={product} className="h-44 w-full sm:h-auto sm:max-h-88" />
        </section>
    );
}
