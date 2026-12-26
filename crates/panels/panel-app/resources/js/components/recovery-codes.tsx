import { Download } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Link } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { CopyValue } from './copy-value';

export function RecoveryCodes({ codes }: { codes: string[] }) {
    const region = useRef<HTMLElement>(null);
    const list = codes.join('\n');
    const file = `Códigos de recuperação da sua conta. Cada um funciona uma vez.\n\n${list}\n`;

    useEffect(() => region.current?.focus(), []);

    return (
        <section ref={region} tabIndex={-1} aria-label="Códigos de recuperação" className="grid gap-4 outline-none">
            <CopyValue label="Códigos de recuperação" value={list} />
            <Link
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(file)}`}
                download="codigos-de-recuperacao.txt"
                className={buttonVariants({
                    variant: 'secondary',
                    fullWidth: true,
                    className: 'min-h-11 gap-2 no-underline',
                })}
            >
                <Download className="size-4" aria-hidden="true" /> Baixar códigos
            </Link>
            <Typography.Paragraph size="sm" color="muted">
                Eles só aparecem agora. Guarde fora do celular que você usa para entrar, como em um gerenciador de
                senhas. Quem tiver um código e a sua senha consegue entrar na sua conta.
            </Typography.Paragraph>
        </section>
    );
}
