import { Form, Link } from '@inertiajs/react';
import { ArrowUpRight, LogOut, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { SubmitButton } from '@/components/forms/submit-button';
import { Link as NativeLink } from '@/components/ui/link';
import { HeartMark } from '../../../../components/heart-mark';
import { panelUrls } from '../../../../lib/urls';
import { programs } from '../catalog';
import type { ProgramPage } from '../types';
import { urls } from '../urls';
import '../program.css';

// The ID and each product have their own theme on the root element, so links between them load the whole page.
export function ProgramLayout({
    product,
    member,
    notice,
    demonstration,
    children,
}: ProgramPage & { children: ReactNode }) {
    const { name, other } = programs[product];
    return (
        <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 sm:px-8">
            <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
                <Link
                    href={urls.show(product)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-lg text-xl tracking-tight text-foreground focus-visible:outline-2 focus-visible:outline-focus"
                >
                    <HeartMark className="h-6 w-7" />
                    <span>
                        <strong>He4rt</strong> {name}
                    </span>
                </Link>
                <nav aria-label="Aplicações" className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <NativeLink
                        href={panelUrls.product(other.id)}
                        data-testid="other-app"
                        className="min-h-11 gap-1.5 text-sm font-semibold text-muted"
                    >
                        {other.name} <ArrowUpRight className="size-4" aria-hidden="true" />
                    </NativeLink>
                    <NativeLink
                        href={panelUrls.landing()}
                        data-testid="identity"
                        className="min-h-11 gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold text-foreground"
                    >
                        <ShieldCheck className="size-4 text-accent" aria-hidden="true" /> He4rt ID
                    </NativeLink>
                    {member && (
                        <Form action={urls.logout(product)} method="post">
                            <SubmitButton
                                variant="ghost"
                                className="min-h-11 text-muted"
                                pendingLabel="Saindo"
                                icon={<LogOut className="size-4" aria-hidden="true" />}
                            >
                                Sair
                            </SubmitButton>
                        </Form>
                    )}
                </nav>
            </header>
            <main className="min-w-0 flex-1" data-testid={member ? 'dashboard' : undefined}>
                {notice && (
                    <StatusAlert status="danger" className="mb-4">
                        {notice}
                    </StatusAlert>
                )}
                {children}
            </main>
            <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-border py-6 text-sm text-muted">
                He4rt {name} {demonstration && <span>Ambiente de demonstração</span>}
            </footer>
        </div>
    );
}
