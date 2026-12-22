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
};
const icon = (id) =>
    `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${Object.hasOwn(shapes, id) ? shapes[id] : shapes.app}"/></svg>`;
const brand = `<a class="brand" href="${issuer}">${heart}<span>He4rt <b>ID</b></span></a>`;
const field = (name, value) => `<input type="hidden" name="${name}" value="${esc(value)}">`;
const link = (href, label, kind = '') => `<a class="button ${kind}" href="${href}">${label}</a>`;
function layout(title, body, nav = '', type = '') {
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="color-scheme" content="dark"><title>${title} · He4rt ID</title><link rel="stylesheet" href="/identity.css"><script src="/identity.js" defer></script></head>
 <body class="${type}"><header><div class="wrap">${brand}<nav aria-label="Navegação principal">${nav}</nav></div></header><main class="wrap" id="main">${body}</main>
 <footer class="wrap"><a href="${origins.developers}">${icon('developers')} He4rt Developers</a><a href="${issuer}/.well-known/openid-configuration">OpenID Connect ${icon('external')}</a></footer>
</body></html>`;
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

export function developers() {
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
