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
    shield: 'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
    copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
    key: 'M13 13a6 6 0 1 0-2-2L2 20v2h4l2-2v-2h2v-2zM17 7h.01',
    time: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    plus: 'M5 12h14M12 5v14',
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
 <body class="${type}"><header><div class="wrap">${brand}<nav aria-label="Navegação principal">${nav}</nav></div></header><main class="wrap" id="main">${body}</main>
 <footer class="wrap"><a href="${origins.developers}">${icon('developers')} He4rt Developers</a><a href="${issuer}/.well-known/openid-configuration">OpenID Connect ${icon('external')}</a></footer>
 <dialog aria-labelledby="confirm-title" aria-describedby="confirm-detail"><h2 id="confirm-title">Confirmar alteração</h2><p id="confirm-detail"></p><div class="actions"><button class="ghost" data-close autofocus>Cancelar</button><button class="danger" data-accept>Confirmar</button></div></dialog></body></html>`;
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
        `<section class="hero"><div><span class="eyebrow">Identidade He4rt</span>
   <h1>Uma conta.<br><em>Toda a He4rt.</em></h1><p>Use o mesmo login para estudar, participar de eventos e criar aplicações na comunidade.</p>
   <div class="actions">${link('/register', 'Criar conta ' + icon('arrow'))}${link('/login', 'Entrar', 'secondary')}</div></div>
   <img class="pass" src="/identity-pass.svg" alt="" width="660" height="500"></section>
   <h2 class="section-title">Aplicações He4rt</h2>${products()}`,
        `<a class="navlink" href="${origins.developers}">${icon('developers')} Developers</a>${link('/login', 'Entrar ' + icon('arrow'), 'ghost')}`,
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
        `<section class="profile"><span class="avatar" aria-hidden="true">${esc(Array.from(user.name)[0]?.toUpperCase() ?? '')}</span><div><small>Minha conta</small><h1>${esc(user.name)}</h1><p>${esc(user.email)}</p></div><span class="tag ${user.password_only ? 'local' : ''}">${icon('shield')} ${user.password_only ? 'Teste local · Somente senha' : 'Dois fatores ativos'}</span></section>
 ${removed ? '<p role="status" class="notice">Acesso retirado. As sessões já abertas são gerenciadas pelo produto.</p>' : ''}
 ${products()}<div class="columns"><section class="card"><h2>${icon('shield')} Aplicações conectadas <span class="count">${grants.length}</span></h2><p>Os aplicativos recebem o mesmo identificador. Seu nome, e-mail e permissões ficam privados.</p>
 ${items || '<div class="empty">Entre em uma aplicação para vê-la aqui.</div>'}</section>
 <section class="card"><h2>${icon('time')} Atividade recente</h2><p>Horário de Brasília</p>
 ${events.map((e) => `<div class="row event"><span class="glyph ${esc(e.client)}">${icon(e.client)}</span><div><strong>${esc(e.name)}</strong><small>${esc(e.action)}</small></div><time>${time(e.at)}</time></div>`).join('') || '<div class="empty">Nenhuma conexão registrada.</div>'}</section></div>`,
        `<a class="navlink" href="${origins.developers}">Developers</a>${logout(csrf)}`,
    );
}
export function decision(app, user, csrf, tx, kind) {
    const again = kind === 'reauth';
    return layout(
        'Confirmar acesso',
        `<article class="card focused"><div class="pair"><span class="glyph">${heart}</span><i></i><span class="glyph ${esc(app.id)}">${icon(app.id)}</span></div><small>${esc(new URL(app.callback).host)}</small>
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
const copyButton = (id, label) =>
    `<button type="button" class="copy ghost" aria-label="${label}" title="${label}" data-copy="${id}">${icon('copy')}</button>`;
const docs = `<a class="navlink" href="${issuer}/.well-known/openid-configuration">OpenID Connect ${icon('external')}</a>`;

function developerIntro() {
    return layout(
        'Desenvolvedores',
        `<section class="hero for-devs">
    <div><span class="eyebrow">He4rt Developers</span>
    <h1>Login He4rt<br><em>no seu app.</em></h1>
    <p>Conecte seu backend com OpenID Connect. A He4rt cuida do login e você define as permissões.</p>
    <div class="actions">${link('/login', 'Entrar com He4rt ID ' + icon('arrow'))}</div></div>
    <aside class="terminal" aria-label="Exemplo de configuração do cliente">
    <div>${icon('developers')} <strong>oidc.json</strong> ${copyButton('config', 'Copiar configuração')}</div>
    <pre id="config">{
  <b>"issuer"</b>: <i>"${issuer}"</i>,
  <b>"scope"</b>: <i>"openid"</i>,
  <b>"response_type"</b>: <i>"code"</i>,
  <b>"code_challenge_method"</b>: <i>"S256"</i>,
  <b>"token_endpoint_auth_method"</b>: <i>"client_secret_basic"</i>
}</pre></aside></section>
    <h2 class="section-title">Como integrar</h2>
    <ol class="steps">
      <li><strong>Cadastre seu app</strong><small>Informe o nome e a URL de retorno HTTPS.</small></li>
      <li><strong>Guarde as credenciais</strong><small>Salve o segredo no backend e aguarde a aprovação.</small></li>
      <li><strong>Teste a conexão</strong><small>Entre pelo seu app e autorize o acesso à sua identidade.</small></li>
    </ol>`,
        docs,
        'welcome',
    );
}

function clientRow(a, csrf) {
    const status = {
        active: 'Ativa',
        pending: 'Em revisão',
        disabled: 'Desativada',
        creating: 'Cadastrando',
        disabling: 'Desativação pendente',
    };
    const ref = 'client-' + a.id;
    return `<article class="card client" data-client="${esc(a.name)}">
      <div class="client-heading"><span class="glyph">${icon('app')}</span>
        <h2>${esc(a.name)}</h2><span class="badge ${esc(a.status)}">${status[a.status]}</span></div>
      <small>Client ID</small><div class="value"><code id="${ref}">${esc(a.id)}</code>${copyButton(ref, 'Copiar Client ID de ' + esc(a.name))}</div>
      <small>URL de retorno</small><div class="value"><code id="${ref}-uri">${esc(a.callback)}</code>${copyButton(ref + '-uri', 'Copiar retorno de ' + esc(a.name))}</div>
      ${a.status === 'pending' ? '<p class="hint">Aguardando aprovação do operador do He4rt ID.</p>' : ''}
      ${
          !['active', 'pending'].includes(a.status)
              ? ''
              : `<div class="actions">${post('/rotate', csrf, icon('key') + ' Trocar segredo', 'secondary', field('id', a.id), 'Trocar o segredo de ' + a.name + '? O anterior deixará de funcionar e os acessos concedidos serão removidos.')}
      ${post('/disable', csrf, 'Desativar', 'destructive', field('id', a.id), 'Desativar ' + a.name + '? A aplicação perderá os acessos concedidos e deixará de aceitar novos logins.')}</div>`
      }</article>`;
}

function credentials(created) {
    return `<section class="card credential" aria-labelledby="credentials-title"><h2 id="credentials-title">${icon('key')} Salve suas credenciais</h2>
    <p>O segredo aparece apenas nesta resposta. Guarde-o no backend antes de sair desta página.</p>
    <small>Client ID</small><div class="value"><code id="client-id">${esc(created.id)}</code>${copyButton('client-id', 'Copiar Client ID')}</div>
    <small>Client secret</small><div class="value"><code id="client-secret" class="masked" aria-hidden="true">${esc(created.token)}</code><button type="button" data-reveal aria-controls="client-secret" aria-expanded="false" class="ghost">Mostrar</button>${copyButton('client-secret', 'Copiar segredo')}</div></section>`;
}
export function developers({ owner, apps, csrf, warning, created, draft = {} }) {
    if (!owner) return developerIntro();
    return layout(
        'Aplicações',
        `<div class="compact"><span class="eyebrow">He4rt Developers</span><h1>Minhas aplicações</h1>
    <p>Registre clientes web e gerencie as credenciais de acesso ao He4rt ID.</p></div>
    ${created ? credentials(created) : ''}
    <div class="columns console"><section class="card"><h2>${icon('plus')} Nova aplicação</h2>
    <form method="post" action="/apps" class="fields">${field('csrf', csrf)}
      <label>Nome da aplicação<input name="name" required minlength="2" maxlength="60" placeholder="Clube de projetos" value="${esc(draft.name ?? '')}"></label>
      <label>URL de retorno HTTPS<input name="callback" required type="url" maxlength="500" placeholder="https://clube.localhost:19990/callback" value="${esc(draft.callback ?? '')}" aria-describedby="callback-tip"></label>
      <small id="callback-tip">Use o endereço exato, sem parâmetros nem fragmento.</small>
      ${warning ? `<p role="alert">${esc(warning)}</p>` : ''}
      <button>Cadastrar aplicação ${icon('arrow')}</button>
    </form>
    <details><summary>Configuração do cliente</summary>
    <small>Emissor</small><div class="value"><code id="issuer">${issuer}</code>${copyButton('issuer', 'Copiar emissor')}</div>
    <small>Authorization Code · PKCE S256 · Basic</small>
    <small>Escopo <b>openid</b></small></details></section>
    <section class="stack"><div class="tools"><h2>Aplicações <span class="count">${apps.length}</span></h2>
    ${apps.length > 1 ? '<input type="search" aria-label="Buscar aplicações" placeholder="Buscar pelo nome" data-filter>' : ''}</div>
    ${apps.map((a) => clientRow(a, csrf)).join('')}
    <div class="card empty" data-empty ${apps.length ? 'hidden' : ''}>${icon('app')}<strong>${apps.length ? 'Nenhum resultado' : 'Nenhuma aplicação ainda'}</strong>
    <small>${apps.length ? 'Experimente outro nome.' : 'Cadastre a primeira aplicação para acompanhar a aprovação e consultar o Client ID.'}</small></div>
    </section></div>`,
        docs + logout(csrf),
    );
}
