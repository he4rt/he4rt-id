export function focusApplication(clientId?: string) {
    const card = clientId ? document.getElementById('client-' + clientId) : null;
    const target = card ?? document.getElementById('registered-apps');
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start' });
}
