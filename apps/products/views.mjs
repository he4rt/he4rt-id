import { artwork } from './artwork.mjs';

const icons = {
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    external: 'M5 19 19 5m-12 0h12v12',
    exit: 'M9 4H4v16h5m0-8h12m-5-5 5 5-5 5',
    check: 'm5 12 5 5L20 7',
    plus: 'M5 12h14m-7-7v14',
    shield: 'm12 3 8 3v6q0 5-8 9-8-4-8-9V6z M9 12l2 2 4-4',
    stage: 'M3 4h18v12H3zM12 16v5M8 21h8',
    studio: 'M4 18v-4L15 3l5 5L9 19H4Zm8-12 5 5',
    clock: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    book: 'M12 7Q7 3 2 5v14q5-2 10 2 5-4 10-2V5q-5-2-10 2v14',
    mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4M8 22h8',
    down: 'm6 9 6 6 6-6',
    back: 'M19 12H5m6 6-6-6 6-6',
    warning: 'M12 8v5m0 3v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
};
function icon(name) {
    return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
const mark = `<svg aria-hidden="true" viewBox="0 0 32 32" width="26" height="26" fill="currentColor"><path d="M4 5h8v4h8V5h8v4h4v10h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V9h4z"/><path d="M6 10h4v4H6z" fill="white"/></svg>`;
const details = {
    academy: {
        name: 'Academy',
        other: 'Conf',
        label: 'Trilha de backend',
        title: 'Rust na prática',
        intro: 'Da primeira rota aos testes de integração. Construa uma API de eventos em três aulas.',
        description: '1h 15min',
        list: 'Plano de estudos',
        summary: 'aulas concluídas',
        action: 'Marcar como concluída',
        undo: 'Desmarcar aula',
        items: [
            ['01', 'O primeiro endpoint', 'Rotas e respostas HTTP', '18 min'],
            ['02', 'Persistência com PostgreSQL', 'Modelos e migrações', '32 min'],
            ['03', 'Testes que isolam falhas', 'Requisições e casos de erro', '25 min'],
        ],
    },
    conf: {
        name: 'Conf',
        other: 'Academy',
        label: 'Edição da comunidade',
        title: 'He4rt Conf',
        intro: 'Explore os bastidores de aplicações reais em três palestras da comunidade. Escolha as suas favoritas.',
        description: 'Palco principal',
        list: 'Programação',
        summary: 'palestras salvas',
        action: 'Salvar na agenda',
        undo: 'Remover da agenda',
        items: [
            ['14h', 'A vida de uma requisição', 'Do navegador ao servidor', '30 min'],
            ['15h', 'Identidade sem fronteiras', 'SSO e o papel de cada produto', '40 min'],
            ['16h', 'Serviços que sobrevivem a falhas', 'Uma conversa sobre resiliência', '45 min'],
        ],
    },
};
const roles = { student: 'Estudante', instructor: 'Instrutor', attendee: 'Participante' };

function navigation(info, issuer, other, user) {
    return `<header>
    <a class="brand" href="/"><span>${mark} He4rt</span> ${info.name}</a>
    ${user ? `<a href="/#access" class="mobile-role badge">${roles[user.role]}</a>` : ''}
    <nav aria-label="Aplicações">
      <a href="${other}/" data-testid="other-app">${info.other} ${icon('external')}</a>
      <a class="id-link" href="${issuer}/" data-testid="identity">${icon('shield')} He4rt ID</a>
      ${user ? `<form method="post" action="/logout"><button class="quiet" data-testid="logout">Sair <span>da ${info.name}</span> ${icon('exit')}</button></form>` : ''}
    </nav>
  </header>`;
}

function access(info, user) {
    if (!user)
        return `<div class="actions">
    <a class="button primary" href="/login" data-testid="login">Entrar com He4rt ID ${icon('arrow')}</a>
    <a class="quiet" href="/login?prompt=none" data-testid="silent">Usar sessão existente</a>
  </div>`;
    return `<div class="progress">
    <label for="progress">${user.selections.length} de ${info.items.length} ${info.summary} <strong>${Math.round((user.selections.length * 100) / info.items.length)}%</strong></label>
    <progress id="progress" value="${user.selections.length}" max="${info.items.length}"></progress>
  </div>`;
}

function content(info, user) {
    const tiles = info.items
        .map(([number, title, topic, duration], index) => {
            const selected = user?.selections.includes(index + 1);
            return `<li class="${selected ? 'selected' : ''}">
      <span class="index">${number}</span>
      <div><h3>${title}</h3><p>${topic}</p></div>
      <span class="duration">${icon('clock')}${duration}</span>
      ${
          user
              ? `<form action="/selection/${index + 1}" method="post">
        <button type="submit" class="toggle" aria-pressed="${selected}" title="${selected ? info.undo : info.action}" aria-label="${selected ? info.undo : info.action} · ${title}">${icon(selected ? 'check' : 'plus')}</button>
      </form>`
              : ''
      }
    </li>`;
        })
        .join('');
    return `<section class="catalog"><h2>${info.list} <span class="total">${info.items.length}</span></h2>
    ${user ? `<p>Clique em + para ${info.action.toLowerCase()}.</p>` : ''}
    <ol>${tiles}</ol></section>`;
}

function permissions(info, academy, user) {
    const instructor = user?.role === 'instructor';
    const demo = `<div class="demo">
    <h3>Modo de demonstração</h3>
    <p>Troque de papel só na Academy. Seu acesso à Conf continua igual.</p>
    <form method="post" action="/role">
      <button class="button secondary" data-testid="toggle-role">${instructor ? 'Voltar a estudante' : 'Testar como instrutor'}</button>
    </form>
  </div>`;
    return `<aside id="access">
    <h2>${icon('shield')} ${user ? 'Seu acesso' : 'Uma conta He4rt'}</h2>
    ${
        user
            ? `
      <div class="identity"><strong>He4rt ID</strong><span class="badge" data-testid="role">${roles[user.role]}</span></div>
      <p>Você está na ${info.name}. Sair daqui encerra apenas esta sessão.</p>
      ${instructor ? `<a class="button primary" href="/studio" data-testid="studio">${icon('studio')} Abrir sala de instrutores</a>` : ''}
      ${academy ? demo : ''}
    `
            : `<p>Entre ou crie sua conta para ${academy ? 'guardar o progresso das aulas' : 'montar sua agenda de palestras'}. Use a mesma conta na ${info.other}.</p>`
    }
    <details><summary>Opções de autenticação ${icon('down')}</summary>
      <a href="/login?prompt=login" data-testid="reauth">Entrar de novo ${icon('arrow')}</a>
      <a href="/login?max_age=0" data-testid="fresh">Confirmar identidade agora ${icon('arrow')}</a>
      <a href="/login?prompt=consent" data-testid="consent">Revisar autorização ${icon('arrow')}</a>
      ${user ? `<a href="/login?prompt=none" data-testid="silent">Verificar sessão central ${icon('arrow')}</a>` : ''}
    </details>
  </aside>`;
}

function studio() {
    return `<section class="studio">
    <a class="quiet" href="/">${icon('back')} Voltar à trilha</a>
    <p class="eyebrow">Material exclusivo</p>
    <h1>Sala de instrutores</h1>
    <article>
      <h2>Roteiro da aula 01</h2>
      <p>Desafio da turma</p>
      <h3>Desenhe uma API para a programação da He4rt Conf.</h3>
      <ol>
        <li>Reserve 5 minutos para definir quais dados uma palestra precisa expor.</li>
        <li>Divida a turma em duplas e peça a cada uma um exemplo de resposta JSON.</li>
        <li>Compare o que as duplas retornam para uma palestra que não existe.</li>
      </ol>
    </article>
  </section>`;
}

export function page({ product, issuer, other, user, message, studio: showStudio }) {
    const info = details[product];
    const academy = product === 'academy';
    return `<!doctype html><html lang="pt-BR" data-theme="auto" data-density="comfortable">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>He4rt ${info.name} · ${showStudio ? 'Sala de instrutores' : info.label}</title>
    <link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/theme.css"><link rel="stylesheet" href="/site.css">
  </head>
  <body class="${product}">
    ${navigation(info, issuer, other, user)}
    <main ${user ? 'data-testid="dashboard"' : ''}>
      ${message ? `<div class="alert" role="alert" data-testid="login-error">${icon('warning')}<span>${message}</span><a href="/login">Entrar</a></div>` : ''}
      ${
          showStudio
              ? studio()
              : `
        <section class="hero">
          <div class="copy">
            <p class="eyebrow">${info.label}</p>
            <h1>${info.title}</h1>
            <p class="intro">${info.intro}</p>
            <p class="meta">${icon(academy ? 'book' : 'mic')} ${academy ? '3 aulas' : '3 palestras'} <span></span> ${icon(academy ? 'clock' : 'stage')} ${info.description}</p>
            ${access(info, user)}
          </div>
          ${artwork(academy)}
        </section>
        <div class="columns">${content(info, user)}${permissions(info, academy, user)}</div>
      `
      }
    </main>
    <footer>He4rt ${info.name} <span>Ambiente de demonstração</span></footer>
  </body></html>`;
}
