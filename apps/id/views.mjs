import { issuer, origins, names } from './settings.mjs';
const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const heart =
    '<svg class="heart" viewBox="0 0 32 28" aria-hidden="true"><path fill="currentColor" d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z"/></svg>';
const shapes = {
    academy: 'M2 8l10-5 10 5-10 5z M6 10v7q6 5 12 0v-7 M22 9v7',
    conf: 'M4 10v4m4-9v14m4-17v20m4-16v12m4-9v6',
    developers: 'M7 6l-6 6 6 6 M17 6l6 6-6 6 M14 3l-4 18',
    app: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    external: 'M6 18 18 6M6 6h12v12',
    check: 'M4 12l5 5L20 6',
    shield: 'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
    exit: 'M10 3H4v18h6 M9 12h12l-4-4m4 4-4 4',
};
const icon = (id) =>
    `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${Object.hasOwn(shapes, id) ? shapes[id] : shapes.app}"/></svg>`;
const brand = `<a class="brand" href="${issuer}">${heart}<span>He4rt <b>ID</b></span></a>`;
const field = (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
const post = (action, csrf, label, kind = '', data = '', confirm = '') =>
    `<form method="post" action="${action}" ${confirm ? 'data-confirm="' + esc(confirm) + '"' : ''}>${field('csrf', csrf)}${data}<button class="${kind}">${label}</button></form>`;
const logout = (csrf) => post('/logout', csrf, icon('exit') + ' Sair', 'ghost');
const link = (href, label, kind = '') => `<a class="button ${kind}" href="${href}">${label}</a>`;
function layout(title, body, nav = '', type = '') {
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="color-scheme" content="dark"><title>${title} · He4rt ID</title><link rel="stylesheet" href="/identity.css"><script src="/identity.js" defer></script></head>
 <body class="${type}"><header><div class="wrap">${brand}<nav>${nav}</nav></div></header><main class="wrap">${body}</main>
 <footer class="wrap"><span>He4rt Developers</span><a href="${issuer}/.well-known/openid-configuration">OpenID Connect ${icon('external')}</a></footer>
 <dialog aria-labelledby="confirm-title"><h2 id="confirm-title">Confirmar alteração</h2><p></p><div class="actions"><button class="ghost" data-close>Cancelar</button><button class="danger" data-accept>Confirmar</button></div></dialog></body></html>`;
}
const description = {
    academy: 'Cursos e trilhas de estudo',
    conf: 'Programação e palestras',
    developers: 'Aplicações e credenciais',
};
const products = () =>
    `<div class="products">${Object.entries(origins)
        .map(
            ([id, url]) =>
                `<a href="${url}"><span class="glyph ${id}">${icon(id)}</span><span><strong>${names[id]}</strong><small>${description[id]}</small></span>${icon('external')}</a>`,
        )
        .join('')}</div>`;
export function landing() {
    return layout(
        'Início',
        `<section class="hero"><div><span class="eyebrow">Identidade da comunidade</span>
   <h1>Uma conta.<br><em>Toda a He4rt.</em></h1><p>Entre uma vez para estudar, participar de eventos e criar aplicações. Você controla os acessos em um só lugar.</p>
   <div class="actions">${link('/register', 'Criar conta ' + icon('arrow'))}${link('/login', 'Entrar', 'secondary')}</div></div>
   <div class="orbit" aria-hidden="true"><div class="band"></div><div class="pass"><div class="line">${heart}<strong>HE4RT / ID</strong></div><div class="keyart"></div><div class="line"><i></i>${icon('shield')}</div></div></div></section>
   <h2 class="section-title">Explore o ecossistema</h2>${products()}`,
        `<a class="navlink" href="${origins.developers}">Desenvolvedores</a>${link('/login', 'Entrar', 'ghost')}`,
        'welcome',
    );
}
const time = (at) =>
    new Date(at).toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'America/Sao_Paulo',
    });
export function central(user, grants, events, csrf, removed) {
    const items = grants
        .map(
            (
                a,
            ) => `<div class="row"><span class="glyph ${esc(a.id)}">${icon(a.id)}</span><div><strong>${esc(a.name)}</strong><small>${esc(new URL(a.callback).host)}</small></div>
 ${post('/revoke', csrf, 'Retirar acesso', 'ghost', field('client', a.id), 'Retirar o acesso de ' + a.name + '? Novos logins exigirão sua autorização. Encerre também a sessão dentro do produto se desejar sair.')}</div>`,
        )
        .join('');
    return layout(
        'Minha conta',
        `<section class="profile"><span class="avatar">${esc(Array.from(user.name)[0].toUpperCase())}</span><div><small>Minha conta</small><h1>${esc(user.name)}</h1><p>${esc(user.email)}</p></div><span class="tag">${icon('shield')} ${user.password_only ? 'Teste local · Somente senha' : 'Dois fatores ativos'}</span></section>
 ${removed ? '<p role="status" class="notice">Acesso retirado. As sessões já abertas são gerenciadas pelo produto.</p>' : ''}
 ${products()}<div class="columns"><section class="card"><h2>Aplicações conectadas</h2><p>As aplicações recebem o mesmo identificador da sua conta. Nome, e-mail e permissões ficam fora do login.</p>
 ${items || '<div class="empty">Entre em uma aplicação para vê-la aqui.</div>'}</section>
 <section class="card"><h2>Atividade recente</h2><p>Últimos acessos e alterações · Brasília</p>
 ${events.map((e) => `<div class="row event"><span class="dot"></span><div><strong>${esc(e.name)}</strong><small>${esc(e.action)}</small></div><time>${time(e.at)}</time></div>`).join('') || '<div class="empty">Nenhuma conexão registrada.</div>'}</section></div>`,
        logout(csrf),
    );
}
export function decision(app, user, csrf, tx, kind) {
    const again = kind === 'reauth';
    return layout(
        'Confirmar acesso',
        `<article class="card focused"><span class="glyph ${esc(app.id)}">${icon(app.id)}</span><small>${esc(new URL(app.callback).host)}</small>
 <h1>${again ? 'Confirme sua identidade' : 'Entrar em ' + esc(app.name) + '?'}</h1>
 <p>${again ? esc(app.name) + ' pediu uma autenticação recente. Entre novamente com a mesma conta.' : 'Esta aplicação receberá o mesmo identificador que as outras aplicações conectadas. Isso permite reconhecer sua conta entre elas. Seu e-mail, senha e permissões não serão enviados.'}</p>
 <div class="userline">${icon('shield')} ${esc(user.email)}</div>
 <form method="post" action="/decision?tx=${tx}" class="actions">${field('csrf', csrf)}<button name="choice" value="deny" class="ghost">Recusar</button>
 <button name="choice" value="${again ? 'reauth' : 'allow'}">${again ? 'Entrar novamente' : 'Permitir acesso'}</button></form></article>`,
    );
}
export function problem(title, text) {
    return layout(
        'Acesso interrompido',
        `<article class="card focused"><h1>${esc(title)}</h1><p>${esc(text)}</p>${link(issuer, 'Voltar ao He4rt ID')}</article>`,
    );
}
export function developers({ owner, apps, csrf, warning, created }) {
    const heading = '<span class="eyebrow">He4rt Developers</span>';
    if (!owner)
        return layout(
            'Desenvolvedores',
            `<section class="intro">${heading}<h1>Conecte sua aplicação<br>ao <em>He4rt ID.</em></h1><p>Cadastre um cliente web com backend. Receba um identificador por OpenID Connect e defina as permissões no seu produto.</p>${link('/login', 'Entrar com He4rt ID ' + icon('arrow'))}</section>`,
        );
    const rows = apps
        .map(
            (
                a,
            ) => `<section class="card client"><small>${{ active: 'Ativa', pending: 'Em revisão', disabled: 'Desativada', creating: 'Cadastrando', disabling: 'Desativação pendente' }[a.status]}</small><h2>${esc(a.name)}</h2>
 <code>${esc(a.id)}</code><p>${esc(a.callback)}</p>${
     !['active', 'pending'].includes(a.status)
         ? ''
         : `<div class="actions">${post('/rotate', csrf, 'Trocar segredo', 'secondary', field('id', a.id), 'O segredo anterior deixará de funcionar e os acessos concedidos serão removidos.')}
 ${post('/disable', csrf, 'Desativar', 'ghost', field('id', a.id), 'A aplicação deixará de aceitar novos logins e perderá as concessões.')}</div>`
 }</section>`,
        )
        .join('');
    return layout(
        'Aplicações',
        `<section class="intro compact">${heading}<h1>Minhas aplicações</h1><p>Clientes web confidenciais · Authorization Code com PKCE S256 e Basic</p></section>
 ${created ? `<section class="card credential"><h2>Salve as credenciais no seu backend</h2><p>O segredo aparece apenas nesta resposta. Após o cadastro, aguarde a aprovação do responsável pelo ID.</p><small>Client ID</small><code id="client-id">${esc(created.id)}</code><small>Client secret</small><code id="client-secret">${esc(created.token)}</code><button class="secondary" data-copy>Copiar segredo</button></section>` : ''}
 <div class="columns"><section class="card"><h2>Nova aplicação</h2>
 <form method="post" action="/apps" class="fields">${field('csrf', csrf)}
 <label>Nome da aplicação<input required name="name" minlength="2" maxlength="60" placeholder="Clube de projetos"></label>
 <label>URL de retorno HTTPS<input name="callback" required type="url" maxlength="500" placeholder="https://meuapp.dev/callback"></label>
 <small>Use o endereço exato, sem parâmetros nem fragmento.</small>
 ${warning ? `<p role="alert">${esc(warning)}</p>` : ''}
 <button>Cadastrar aplicação</button></form></section>
 <div class="stack">${rows || '<section class="card"><h2>Nenhuma aplicação ainda</h2><p>Seu primeiro cliente aparecerá aqui após o cadastro.</p></section>'}</div></div>`,
        logout(csrf),
    );
}
