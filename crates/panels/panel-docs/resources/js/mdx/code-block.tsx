import { Check, Copy } from 'lucide-react';
import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs } from '@/components/ui/tabs';

export function CodeBlock({ children }: { children?: ReactNode }) {
    const code = useRef<HTMLPreElement>(null);
    const [message, setMessage] = useState('');
    const language = isValidElement<{ className?: string }>(children)
        ? children.props.className?.replace('language-', '')
        : undefined;

    useEffect(() => {
        if (!message) return;
        const timeout = setTimeout(() => setMessage(''), 2400);
        return () => clearTimeout(timeout);
    }, [message]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(code.current?.textContent ?? '');
            setMessage('Copiado');
        } catch {
            setMessage('Selecione e copie o código.');
        }
    }

    const Icon = message === 'Copiado' ? Check : Copy;
    return (
        <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
            <div className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-4 pe-1 text-xs font-medium text-muted">
                <span>{language && language !== 'text' ? language : 'Exemplo'}</span>
                <span role="status" className="ms-auto">
                    {message}
                </span>
                <Button aria-label="Copiar código" variant="ghost" isIconOnly className="size-11" onPress={copy}>
                    <Icon aria-hidden="true" className="size-4" />
                </Button>
            </div>
            <pre
                ref={code}
                tabIndex={0}
                className="overflow-x-auto p-4 text-sm leading-6 outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-focus"
            >
                {children}
            </pre>
        </div>
    );
}

type Tab = { label: string; children: ReactNode };

export function CodeTab({ children }: Tab) {
    return <>{children}</>;
}

export function CodeTabs({ children }: { children: ReactNode }) {
    const examples = Children.toArray(children).filter(isValidElement<Tab>);
    return (
        <Tabs className="min-w-0">
            <Tabs.ListContainer>
                <Tabs.List aria-label="Exemplos de código">
                    {examples.map(({ props: { label } }) => (
                        <Tabs.Tab key={label} id={label} className="min-h-11">
                            {label}
                            <Tabs.Indicator />
                        </Tabs.Tab>
                    ))}
                </Tabs.List>
            </Tabs.ListContainer>
            {examples.map(({ props: { label, children } }) => (
                <Tabs.Panel key={label} id={label} className="min-w-0 pt-3">
                    {children}
                </Tabs.Panel>
            ))}
        </Tabs>
    );
}
