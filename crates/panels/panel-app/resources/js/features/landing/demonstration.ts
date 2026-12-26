/** A fictional member, with the fields of an ID token issued by He4rt ID. `npm run test:id` compares both. */
export const member = { name: 'Lua Martins', nickname: 'Lua', email: 'lua@example.com' };

export const received = {
    sub: '9384a4e7-18cd-46c8-b8c0-995fd05bf66e',
    identity: { email: null, username: null },
};

export const apps = {
    main: { name: 'Clube de leitura', host: 'clube.example' },
    other: { name: 'Placar', host: 'placar.example' },
};

export type Step = 'before' | 'login' | 'consent' | 'arrived' | 'returned' | 'second-consent' | 'linked';

/** Each duration leaves time to read the caption and what changed. */
export const story: { step: Step; label: string; seconds: number; caption: string }[] = [
    {
        step: 'before',
        label: 'O cadastro de sempre',
        seconds: 5,
        caption: 'Cada app novo pede o mesmo cadastro, outra vez.',
    },
    {
        step: 'login',
        label: 'Um botão',
        seconds: 3.5,
        caption: 'Com o He4rt ID, o cadastro vira um botão.',
    },
    {
        step: 'consent',
        label: 'A permissão',
        seconds: 6,
        caption: 'O He4rt ID pergunta antes de confirmar quem você é para o app.',
    },
    {
        step: 'arrived',
        label: 'O que o app recebe',
        seconds: 6,
        caption: 'Este app pediu só um identificador. Se precisar de um apelido, ele mesmo pergunta.',
    },
    {
        step: 'returned',
        label: 'No dia seguinte',
        seconds: 4.5,
        caption: 'No dia seguinte, o app reconhece o identificador. Ninguém precisa permitir de novo.',
    },
    {
        step: 'second-consent',
        label: 'Outro app',
        seconds: 4,
        caption: 'Outro app da comunidade pede a própria permissão.',
    },
    {
        step: 'linked',
        label: 'A mesma pessoa',
        seconds: 5,
        caption: 'Os dois apps recebem o mesmo identificador. Não sobra base para reconciliar.',
    },
];
