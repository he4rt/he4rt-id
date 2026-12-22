import { Link } from '@inertiajs/react';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import type { Member, Directory } from '../types';
import { urls } from '../urls';

export function Accounts({ directory }: { directory: Directory<Member> }) {
    return (
        <ul className="min-w-0 divide-y divide-border">
            {directory.rows.map(({ id, name, email, admin, suspended, canSuspend }) => (
                <li key={id} className="flex min-w-0 flex-wrap items-center gap-3 py-4">
                    <span
                        aria-hidden="true"
                        className="grid size-10 place-items-center rounded-full bg-accent/10 font-semibold text-accent"
                    >
                        {Array.from(name)[0]?.toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1 basis-44">
                        <Typography.Paragraph weight="semibold" truncate title={name}>
                            {name}
                        </Typography.Paragraph>
                        <Typography.Paragraph color="muted" size="sm" truncate title={email}>
                            #{id} · {email}
                        </Typography.Paragraph>
                    </div>
                    <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:gap-5">
                        <Chip color={admin ? 'accent' : suspended ? 'warning' : 'success'} size="sm">
                            {admin ? 'Administrador' : suspended ? 'Suspensa' : 'Ativa'}
                        </Chip>
                        <Link
                            prefetch
                            className="inline-flex min-h-11 items-center text-sm text-accent hover:underline"
                            href={urls.section('activity', String(id))}
                        >
                            Ver acessos
                        </Link>
                        {canSuspend && (
                            <ConfirmVisit
                                trigger={
                                    <Button variant="outline" className="min-h-11 min-w-28">
                                        {suspended ? 'Reativar' : 'Suspender'}
                                    </Button>
                                }
                                title={suspended ? 'Reativar esta conta?' : 'Suspender esta conta?'}
                                description={
                                    suspended
                                        ? email + ' poderá entrar novamente. As sessões antigas continuarão encerradas.'
                                        : email +
                                          ' perderá o acesso ao He4rt ID, à Academy e à Conf. Aplicações externas podem manter sessões próprias.'
                                }
                                confirmLabel={suspended ? 'Reativar conta' : 'Suspender conta'}
                                action={urls.accountChange(id, suspended, directory)}
                                method="post"
                                data={{ confirmed: 1 }}
                                destructive={!suspended}
                            />
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
