document.addEventListener('submit', (event) => {
    const form = event.target;
    if (form.hasAttribute('aria-busy')) {
        event.preventDefault();
        return;
    }
    form.setAttribute('aria-busy', 'true');
});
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
window.addEventListener('pageshow', () => {
    for (const form of document.querySelectorAll('form[aria-busy]')) form.removeAttribute('aria-busy');
});
