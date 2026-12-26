import { Form, Link } from '@inertiajs/react';
import { ArrowRight, PencilRuler, ShieldCheck } from 'lucide-react';
import { SubmitButton } from '@/components/forms/submit-button';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Disclosure } from '@/components/ui/disclosure';
import { Link as NativeLink } from '@/components/ui/link';
import { Typography } from '@/components/ui/typography';
import { programs } from '../catalog';
import type { Membership, ProductId, ProgramPage } from '../types';
import { urls } from '../urls';

function RoleSwitch({ instructor }: { instructor: boolean }) {
    return (
        <div className="grid gap-2 border-t border-border pt-4">
            <Typography.Heading level={3}>Modo de demonstração</Typography.Heading>
            <Typography.Paragraph size="sm" color="muted">
                Troque de papel só na Academy. Seu acesso à Conf continua igual.
            </Typography.Paragraph>
            <Form action={urls.role()} method="put" options={{ preserveScroll: true }}>
                <SubmitButton variant="outline" fullWidth className="min-h-11" pendingLabel="Trocando de papel">
                    {instructor ? 'Voltar a estudante' : 'Testar como instrutor'}
                </SubmitButton>
            </Form>
        </div>
    );
}

type MemberAccessProps = { product: ProductId; member: Membership; demonstration: boolean };

function MemberAccess({ product, member, demonstration }: MemberAccessProps) {
    const instructor = member.role === 'instructor';
    return (
        <>
            <div className="flex items-center justify-between gap-3">
                <strong className="text-sm">He4rt ID</strong>
                <Chip size="sm" color="accent" data-testid="role">
                    {member.roleLabel}
                </Chip>
            </div>
            <Typography.Paragraph size="sm" color="muted">
                Você está na {programs[product].name}. Sair daqui encerra apenas esta sessão.
            </Typography.Paragraph>
            {instructor && (
                <Link
                    href={urls.studio()}
                    data-testid="studio"
                    className={buttonVariants({ fullWidth: true, className: 'min-h-11' })}
                >
                    <PencilRuler className="size-4" aria-hidden="true" /> Abrir sala de instrutores
                </Link>
            )}
            {demonstration && product === 'academy' && <RoleSwitch instructor={instructor} />}
        </>
    );
}

export function Access({ product, member, demonstration }: Omit<ProgramPage, 'notice'>) {
    const options = [
        { id: 'reauth', label: 'Entrar de novo', href: urls.login(product, { prompt: 'login' }) },
        { id: 'fresh', label: 'Confirmar identidade agora', href: urls.login(product, { max_age: '0' }) },
        { id: 'consent', label: 'Revisar autorização', href: urls.login(product, { prompt: 'consent' }) },
        ...(member
            ? [{ id: 'silent', label: 'Verificar sessão central', href: urls.login(product, { prompt: 'none' }) }]
            : []),
    ];
    return (
        <aside className="min-w-0">
            <Card className="gap-4 border border-border p-5 shadow-none sm:p-6">
                <Typography.Heading level={2} className="flex items-center gap-2">
                    <ShieldCheck className="size-5 text-accent" aria-hidden="true" />
                    {member ? 'Seu acesso' : 'Uma conta He4rt'}
                </Typography.Heading>
                {member ? (
                    <MemberAccess product={product} member={member} demonstration={demonstration} />
                ) : (
                    <Typography.Paragraph size="sm" color="muted">
                        {programs[product].invitation}
                    </Typography.Paragraph>
                )}
                <Disclosure className="border-t border-border pt-2">
                    <Disclosure.Heading>
                        <Disclosure.Trigger className="flex min-h-11 w-full items-center justify-between gap-2 text-sm font-semibold">
                            Opções de autenticação <Disclosure.Indicator />
                        </Disclosure.Trigger>
                    </Disclosure.Heading>
                    <Disclosure.Content>
                        <Disclosure.Body className="p-0">
                            {options.map(({ id, label, href }) => (
                                <NativeLink
                                    key={id}
                                    href={href}
                                    data-testid={id}
                                    className="flex min-h-11 w-full items-center justify-between text-sm text-accent"
                                >
                                    {label} <ArrowRight className="size-4" aria-hidden="true" />
                                </NativeLink>
                            ))}
                        </Disclosure.Body>
                    </Disclosure.Content>
                </Disclosure>
            </Card>
        </aside>
    );
}
