import { router } from '@inertiajs/react';
import { Boxes, FlaskConical, KeyRound, SearchX } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/feedback/empty-state';
import { ConfirmVisit } from '@/components/overlays/confirm-visit';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { SearchField } from '@/components/ui/search-field';
import { Typography } from '@/components/ui/typography';
import type { Application } from '../types';
import { urls } from '../urls';
import { CopyValue } from './copy-value';
import { ClientSettings } from './integration-guide';
import { Playground } from './playground';

const labels: Record<string, string> = {
    active: 'Ativa',
    pending: 'Em revisão',
    disabled: 'Desativada',
    rejected: 'Rejeitada',
    creating: 'Cadastrando',
    rotating: 'Trocando segredo',
};

function ApplicationActions({ app }: { app: Application }) {
    return (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <ConfirmVisit
                trigger={
                    <Button variant="secondary" className="min-h-11">
                        <KeyRound aria-hidden="true" className="size-4" />
                        Trocar segredo
                    </Button>
                }
                title={'Trocar o segredo de ' + app.name + '?'}
                description="O segredo atual deixará de funcionar e as autorizações anteriores serão removidas. Atualize o servidor com o novo segredo antes de testar novamente."
                confirmLabel="Trocar segredo"
                action={urls.rotate(app.id)}
                method="post"
                data={{ confirmed: 1 }}
            />
            <ConfirmVisit
                trigger={
                    <Button variant="ghost" className="min-h-11 text-danger">
                        Desativar
                    </Button>
                }
                title={'Desativar ' + app.name + '?'}
                description="Os logins serão bloqueados e os acessos concedidos serão retirados. O endereço de retorno continuará reservado e este cadastro não poderá ser reativado."
                confirmLabel="Desativar aplicação"
                destructive
                action={urls.disable(app.id)}
                method="delete"
                data={{ confirmed: 1 }}
            />
        </div>
    );
}

function normalize(value: string) {
    return value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
}

export function ApplicationList({ applications, issuer }: { applications: Application[]; issuer: string }) {
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<number>();
    const [pending, setPending] = useState(false);
    const term = normalize(search);
    const visible = applications.filter((app) =>
        [app.name, app.project, app.clientId].some((value) => normalize(value).includes(term)),
    );

    function refresh() {
        if (pending) return;
        router.visit(urls.index(), {
            only: ['applications', 'activity', 'status'],
            preserveScroll: true,
            preserveState: true,
            onStart: () => setPending(true),
            onFinish: () => setPending(false),
        });
    }

    return (
        <section aria-label="Aplicações" className="grid min-w-0 grid-cols-1 gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Typography.Heading level={2}>Minhas aplicações</Typography.Heading>
                {applications.length > 0 && (
                    <Button onPress={refresh} variant="outline" className="min-h-11" isDisabled={pending}>
                        Atualizar
                    </Button>
                )}
            </div>
            {applications.length > 1 && (
                <SearchField aria-label="Buscar aplicações" className="min-w-0" value={search} onChange={setSearch}>
                    <SearchField.Group className="min-h-11 min-w-0">
                        <SearchField.SearchIcon />
                        <SearchField.Input
                            placeholder="Nome, projeto ou Client ID"
                            className="min-w-0 text-base md:text-sm"
                        />
                        <SearchField.ClearButton aria-label="Limpar busca" />
                    </SearchField.Group>
                </SearchField>
            )}
            {!visible.length && (
                <Card className="min-w-0 border border-dashed border-border bg-surface/60 shadow-none">
                    {applications.length ? (
                        <EmptyState
                            icon={SearchX}
                            title="Nenhum resultado"
                            description="Tente outro nome ou limpe o campo de busca."
                        />
                    ) : (
                        <EmptyState
                            icon={Boxes}
                            title="Nenhuma aplicação ainda"
                            description="Cadastre seu primeiro projeto para acompanhar a aprovação, configurar o login e testar a autorização."
                        />
                    )}
                </Card>
            )}
            {visible.map((app) => (
                <article key={app.id} data-client-id={app.clientId} className="min-w-0">
                    <Card className="min-w-0 gap-4 border border-border p-5 shadow-none sm:p-6">
                        <Card.Header className="flex-row flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1 basis-44">
                                <Typography.Heading level={3} title={app.name} className="line-clamp-2 wrap-anywhere">
                                    {app.name}
                                </Typography.Heading>
                                <Typography.Paragraph
                                    size="sm"
                                    color="muted"
                                    title={app.project}
                                    className="mt-1 line-clamp-2 wrap-anywhere"
                                >
                                    {app.environment === 'production' ? 'Produção' : 'Teste'} · {app.project}
                                </Typography.Paragraph>
                            </div>
                            <Chip
                                color={
                                    app.status === 'active'
                                        ? 'success'
                                        : app.status === 'pending'
                                          ? 'warning'
                                          : 'default'
                                }
                                size="sm"
                            >
                                {labels[app.status] ?? 'Indisponível'}
                            </Chip>
                        </Card.Header>
                        <CopyValue label="Client ID" value={app.clientId} />
                        <CopyValue label="URL de retorno" value={app.callback} />
                        {app.status === 'pending' && (
                            <Typography.Paragraph color="muted" size="sm">
                                O login será liberado após a aprovação pela equipe do He4rt ID.
                            </Typography.Paragraph>
                        )}
                        {(app.status === 'pending' || app.status === 'active') && (
                            <>
                                <ClientSettings app={app} issuer={issuer} />
                                {app.status === 'active' &&
                                    (selected === app.id ? (
                                        <Playground issuer={issuer} app={app} close={() => setSelected(undefined)} />
                                    ) : (
                                        <Button
                                            variant="outline"
                                            className="min-h-11 self-start"
                                            onPress={() => setSelected(app.id)}
                                        >
                                            <FlaskConical aria-hidden="true" className="size-4" /> Testar autorização
                                        </Button>
                                    ))}
                                <ApplicationActions app={app} />
                            </>
                        )}
                    </Card>
                </article>
            ))}
        </section>
    );
}
