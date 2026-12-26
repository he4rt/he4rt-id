import { Link } from '@inertiajs/react';
import { Activity } from 'lucide-react';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { Typography } from '@/components/ui/typography';
import type { Member, Directory } from '../types';
import { urls } from '../urls';

const columns =
    'md:grid md:grid-cols-[minmax(0,1fr)_6rem_17.5rem] xl:grid-cols-[minmax(0,1fr)_4rem_8rem_26rem] md:items-center md:gap-3';
const tones = [
    'bg-accent/15 text-accent',
    'bg-success/10 text-success',
    'bg-warning/10 text-warning',
    'bg-default text-foreground',
];

function initials(name: string) {
    const parts = name.trim().split(/\s+/);
    return [parts[0], parts.length > 1 ? parts.at(-1) : '']
        .map((part) => Array.from(part ?? '')[0])
        .join('')
        .toUpperCase();
}

export function Accounts({ directory }: { directory: Directory<Member> }) {
    return (
        <div className="min-w-0">
            <div
                aria-hidden="true"
                className={`hidden rounded-lg bg-default/50 px-3 py-2.5 text-xs font-semibold tracking-wide text-muted uppercase ${columns}`}
            >
                <span>Conta</span>
                <span className="hidden xl:block">ID</span>
                <span>Situação</span>
                <span className="text-right">Ações</span>
            </div>
            <ul className="min-w-0 divide-y divide-border">
                {directory.rows.map(({ id, name, email, admin, suspended, instructor, canSuspend }) => (
                    <li
                        key={id}
                        className={`flex min-w-0 flex-wrap items-center gap-3 py-3 md:px-3 md:hover:bg-default/20 ${columns}`}
                    >
                        <div className="flex w-full min-w-0 items-center gap-3">
                            <span
                                aria-hidden="true"
                                className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${tones[id % tones.length]}`}
                            >
                                {initials(name)}
                            </span>
                            <div className="min-w-0 flex-1 basis-44">
                                <div className="flex items-center gap-2">
                                    <Typography.Paragraph size="sm" weight="semibold" truncate title={name}>
                                        {name}
                                    </Typography.Paragraph>
                                    <span className="shrink-0 text-xs text-muted tabular-nums xl:hidden">#{id}</span>
                                </div>
                                <Typography.Paragraph
                                    color="muted"
                                    size="sm"
                                    className="line-clamp-2 wrap-anywhere"
                                    title={email}
                                >
                                    {email}
                                </Typography.Paragraph>
                            </div>
                        </div>
                        <span className="hidden truncate text-sm text-muted tabular-nums xl:block" title={String(id)}>
                            #{id}
                        </span>
                        <div className="flex w-full flex-wrap items-center justify-between gap-2 max-[23rem]:flex-col max-[23rem]:items-start md:contents">
                            <div className="flex flex-wrap gap-1.5">
                                <Chip color={admin ? 'accent' : suspended ? 'warning' : 'success'} size="sm">
                                    {admin ? 'Administrador' : suspended ? 'Suspensa' : 'Ativa'}
                                </Chip>
                                {instructor && <Chip size="sm">Instrutor</Chip>}
                            </div>
                            <div className="contents md:flex md:flex-wrap md:items-center md:justify-end md:gap-x-5">
                                <Link
                                    prefetch
                                    className="inline-flex min-h-11 items-center gap-1.5 text-sm text-accent hover:underline"
                                    href={urls.section('activity', String(id))}
                                >
                                    <Activity aria-hidden="true" className="hidden size-4 sm:block" />
                                    Ver acessos
                                </Link>
                                <div className="flex w-full gap-3 md:w-auto">
                                    <ConfirmVisit
                                        trigger={
                                            <Button
                                                variant="outline"
                                                className="min-h-11 flex-1 rounded-xl md:flex-none"
                                            >
                                                {instructor ? 'Remover instrutor' : 'Tornar instrutor'}
                                            </Button>
                                        }
                                        title={
                                            instructor
                                                ? 'Remover o papel de instrutor?'
                                                : 'Tornar instrutor da Academy?'
                                        }
                                        description={
                                            instructor
                                                ? email + ' voltará a ser estudante e perderá a sala de instrutores.'
                                                : email +
                                                  ' poderá abrir a sala de instrutores da Academy. A Conf não muda.'
                                        }
                                        confirmLabel={instructor ? 'Remover papel' : 'Tornar instrutor'}
                                        action={urls.instructor(id, directory)}
                                        method={instructor ? 'delete' : 'post'}
                                        data={{ confirmed: 1 }}
                                        destructive={instructor}
                                    />
                                    {canSuspend && (
                                        <ConfirmVisit
                                            trigger={
                                                <Button
                                                    variant="outline"
                                                    className="min-h-11 min-w-28 flex-1 rounded-xl md:flex-none"
                                                >
                                                    {suspended ? 'Reativar' : 'Suspender'}
                                                </Button>
                                            }
                                            title={suspended ? 'Reativar esta conta?' : 'Suspender esta conta?'}
                                            description={
                                                suspended
                                                    ? email +
                                                      ' poderá entrar novamente. As sessões antigas continuarão encerradas.'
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
                            </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}
