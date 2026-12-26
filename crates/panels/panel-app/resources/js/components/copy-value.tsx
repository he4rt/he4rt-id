import { Check, Copy } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Typography } from '@/components/ui/typography';

type CopyProps = {
    label: string;
    value: string;
    id?: string;
    masked?: boolean;
    children?: ReactNode;
};

export function CopyValue({ label, value, id, masked = false, children }: CopyProps) {
    const [feedback, setFeedback] = useState<'copied' | 'failed'>();
    useEffect(() => {
        if (!feedback) return;
        const timeout = setTimeout(() => setFeedback(undefined), 2600);
        return () => clearTimeout(timeout);
    }, [feedback]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(value);
            setFeedback('copied');
        } catch {
            setFeedback('failed');
        }
    }

    return (
        <div className="min-w-0">
            <div className="mb-1 flex min-h-5 flex-wrap items-center justify-between gap-x-2 text-xs text-muted">
                {label}
                <span role="status" className="text-accent">
                    {feedback === 'copied' && 'Copiado'}
                    {feedback === 'failed' &&
                        (masked ? 'Mostre o valor e copie manualmente.' : 'Selecione o valor e copie manualmente.')}
                </span>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1 rounded-lg border border-border bg-background ps-2">
                <Typography.Code
                    id={id}
                    aria-hidden={masked}
                    className="min-w-0 flex-1 basis-32 bg-transparent px-1 py-3 text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere select-all"
                >
                    {masked ? '••••••••••••' : value}
                </Typography.Code>
                <div className="ms-auto flex shrink-0 items-center [&>button]:button-inset">
                    {children}
                    <Button
                        variant="ghost"
                        className="size-11 text-muted"
                        isIconOnly
                        aria-label={'Copiar ' + label}
                        onPress={copy}
                    >
                        {feedback === 'copied' ? (
                            <Check aria-hidden="true" className="size-4 text-success" />
                        ) : (
                            <Copy aria-hidden="true" className="size-4" />
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
