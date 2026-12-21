const dialog = document.querySelector('dialog');
let pending;
document.addEventListener('submit', (event) => {
    const form = event.target;
    if (form.hasAttribute('aria-busy')) {
        event.preventDefault();
        return;
    }
    if (form.dataset.confirm && form !== pending) {
        event.preventDefault();
        pending = form;
        const action = form.querySelector('button').textContent.trim();
        dialog.querySelector('h2').textContent = action + '?';
        dialog.querySelector('[data-accept]').textContent = action;
        dialog.querySelector('p').textContent = form.dataset.confirm;
        dialog.showModal();
        return;
    }
    form.setAttribute('aria-busy', 'true');
});
dialog.addEventListener('close', () => {
    pending = undefined;
});
dialog.querySelector('[data-close]').onclick = () => dialog.close();
dialog.querySelector('[data-accept]').onclick = () => {
    if (pending) pending.requestSubmit();
    dialog.close();
};
const notice = document.createElement('div');
notice.className = 'toast';
notice.setAttribute('role', 'status');
document.body.append(notice);
let timer;
for (const copy of document.querySelectorAll('[data-copy]')) {
    copy.onclick = async () => {
        const target = document.getElementById(copy.dataset.copy);
        try {
            await navigator.clipboard.writeText(target.textContent);
            notice.textContent = 'Copiado para a área de transferência';
        } catch {
            notice.textContent = 'Selecione o valor e copie manualmente.';
        }
        clearTimeout(timer);
        timer = setTimeout(() => (notice.textContent = ''), 2400);
    };
}
const reveal = document.querySelector('[data-reveal]');
function hideSecret(hidden) {
    const secret = document.getElementById('client-secret');
    secret.classList.toggle('masked', hidden);
    secret.setAttribute('aria-hidden', String(hidden));
    reveal.setAttribute('aria-expanded', String(!hidden));
    reveal.textContent = hidden ? 'Mostrar' : 'Ocultar';
}
if (reveal) reveal.onclick = () => hideSecret(reveal.getAttribute('aria-expanded') === 'true');
window.addEventListener('pageshow', () => {
    if (reveal) hideSecret(true);
    for (const form of document.querySelectorAll('form[aria-busy]')) form.removeAttribute('aria-busy');
});
const filter = document.querySelector('[data-filter]');
if (filter) {
    const clients = document.querySelectorAll('[data-client]');
    const normalize = (s) => s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
    filter.oninput = () => {
        const term = normalize(filter.value.trim());
        let visible = 0;
        for (const card of clients) {
            card.hidden = !normalize(card.dataset.client).includes(term);
            if (!card.hidden) visible++;
        }
        document.querySelector('[data-empty]').hidden = visible !== 0;
    };
}
