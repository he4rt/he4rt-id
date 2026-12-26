import type { ProductId } from './types';

type Entry = { id: number; marker: string; title: string; topic: string; duration: string };

export type Program = {
    name: string;
    other: { id: ProductId; name: string };
    label: string;
    title: string;
    intro: string;
    count: string;
    description: string;
    list: string;
    summary: string;
    action: string;
    invitation: string;
    entries: Entry[];
};

export const programs: Record<ProductId, Program> = {
    academy: {
        name: 'Academy',
        other: { id: 'conf', name: 'Conf' },
        label: 'Trilha de backend',
        title: 'Rust na prática',
        intro: 'Da primeira rota aos testes de integração. Construa uma API de eventos em três aulas.',
        count: '3 aulas',
        description: '1h 15min',
        list: 'Plano de estudos',
        summary: 'aulas concluídas',
        action: 'Marcar como concluída',
        invitation: 'Entre ou crie sua conta para guardar o progresso das aulas. Use a mesma conta na Conf.',
        entries: [
            { id: 1, marker: '01', title: 'O primeiro endpoint', topic: 'Rotas e respostas HTTP', duration: '18 min' },
            {
                id: 2,
                marker: '02',
                title: 'Persistência com PostgreSQL',
                topic: 'Modelos e migrações',
                duration: '32 min',
            },
            {
                id: 3,
                marker: '03',
                title: 'Testes que isolam falhas',
                topic: 'Requisições e casos de erro',
                duration: '25 min',
            },
        ],
    },
    conf: {
        name: 'Conf',
        other: { id: 'academy', name: 'Academy' },
        label: 'Edição da comunidade',
        title: 'He4rt Conf',
        intro: 'Explore os bastidores de aplicações reais em três palestras da comunidade. Escolha as suas favoritas.',
        count: '3 palestras',
        description: 'Palco principal',
        list: 'Programação',
        summary: 'palestras salvas',
        action: 'Salvar na agenda',
        invitation: 'Entre ou crie sua conta para montar sua agenda de palestras. Use a mesma conta na Academy.',
        entries: [
            {
                id: 1,
                marker: '14h',
                title: 'A vida de uma requisição',
                topic: 'Do navegador ao servidor',
                duration: '30 min',
            },
            {
                id: 2,
                marker: '15h',
                title: 'Identidade sem fronteiras',
                topic: 'SSO e o papel de cada produto',
                duration: '40 min',
            },
            {
                id: 3,
                marker: '16h',
                title: 'Serviços que sobrevivem a falhas',
                topic: 'Uma conversa sobre resiliência',
                duration: '45 min',
            },
        ],
    },
};
