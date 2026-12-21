const dialog = document.querySelector('dialog');
let pending;
document.addEventListener('submit', (event) => {
    const form = event.target;
    if (form.dataset.confirm && form !== pending) {
        event.preventDefault();
        pending = form;
        dialog.querySelector('p').textContent = form.dataset.confirm;
        dialog.showModal();
    }
});
dialog.addEventListener('close', () => {
    pending = undefined;
});
dialog.querySelector('[data-close]').onclick = () => dialog.close();
dialog.querySelector('[data-accept]').onclick = () => {
    if (pending) pending.requestSubmit();
    dialog.close();
};
const copy = document.querySelector('[data-copy]');
if (copy)
    copy.onclick = async () => {
        try {
            await navigator.clipboard.writeText(document.querySelector('#client-secret').textContent);
            copy.textContent = 'Segredo copiado';
        } catch {
            copy.textContent = 'Selecione o segredo e copie manualmente';
        }
    };
