import { Disclosure } from '@/components/ui/disclosure';

export function DisclosureHeading({ children }: { children: string }) {
    return (
        <Disclosure.Heading>
            <Disclosure.Trigger className="flex min-h-11 w-full items-center gap-3 rounded-lg bg-default/50 px-3 py-2 text-start text-sm font-medium text-foreground hover:bg-default aria-expanded:bg-accent/10">
                {children}
                <Disclosure.Indicator className="text-muted data-[expanded=true]:text-accent" />
            </Disclosure.Trigger>
        </Disclosure.Heading>
    );
}
