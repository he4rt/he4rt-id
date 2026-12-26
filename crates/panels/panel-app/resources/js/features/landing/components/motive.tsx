import { Typography } from '@/components/ui/typography';
import { ScatteredBases } from './scattered-bases';

export function Motive() {
    return (
        <section className="grid min-w-0 items-center gap-8 border-t border-border py-14 md:grid-cols-2 md:gap-12 lg:py-20">
            <div className="min-w-0">
                <Typography.Heading level={2} className="ds-display">
                    Por que isso existe
                </Typography.Heading>
                <div className="mt-5 grid max-w-[58ch] gap-4 text-pretty">
                    <Typography.Paragraph color="muted">
                        Toda vez que a gente criava um app novo, precisava dar um jeito de conectar com o GitHub ou com
                        o Google. Cada app virava mais uma base para reconciliar depois.
                    </Typography.Paragraph>
                    <Typography.Paragraph color="muted">
                        Com os projetos da comunidade é parecido. Muita gente pede para a gente revisar, e o teste
                        começa com cadastro, e-mail de confirmação e mais uma senha. Com o He4rt ID, a gente clica em
                        entrar e já vai direto para o feedback.
                    </Typography.Paragraph>
                </div>
            </div>
            <ScatteredBases className="mx-auto h-auto w-full max-w-md" />
        </section>
    );
}
