import './preview.css';
import type { Preview } from '@storybook/react-vite';
import { I18nProvider } from '@/components/ui/i18n';

const contexts = {
    starter: { panel: 'app', theme: 'light', density: 'comfortable' },
    identity: { panel: 'he4rt-id', theme: 'dark', density: 'comfortable' },
    admin: { panel: 'he4rt-id', theme: 'dark', density: 'compact' },
    docs: { panel: 'docs', theme: 'dark', density: 'comfortable' },
};

const preview: Preview = {
    globalTypes: {
        product: {
            description: 'Contexto do produto',
            toolbar: {
                icon: 'browser',
                dynamicTitle: true,
                items: [
                    { value: 'starter', title: 'Starter' },
                    { value: 'identity', title: 'He4rt ID' },
                    { value: 'admin', title: 'Admin do ID' },
                    { value: 'docs', title: 'Documentação' },
                ],
            },
        },
        theme: {
            description: 'Modo de cor',
            toolbar: {
                icon: 'paintbrush',
                dynamicTitle: true,
                items: [
                    { value: 'auto', title: 'Tema do painel' },
                    { value: 'light', title: 'Claro' },
                    { value: 'dark', title: 'Escuro' },
                ],
            },
        },
        density: {
            description: 'Densidade do painel',
            toolbar: {
                icon: 'grid',
                dynamicTitle: true,
                items: [
                    { value: 'auto', title: 'Densidade do painel' },
                    { value: 'comfortable', title: 'Confortável' },
                    { value: 'compact', title: 'Compacta' },
                ],
            },
        },
    },
    initialGlobals: { product: 'starter', theme: 'auto', density: 'auto' },
    parameters: {
        layout: 'fullscreen',
        docs: { codePanel: true },
        backgrounds: { disable: true },
        options: {
            storySort: {
                order: ['Fundamentos', ['Identidade visual', 'Headless'], 'Primitivos', 'Formulários', 'Padrões'],
            },
        },
    },
    decorators: [
        (Story, { globals, parameters }) => {
            const root = document.documentElement;
            root.lang = 'pt-BR';
            const context = contexts[globals.product as keyof typeof contexts] ?? contexts.starter;
            const theme = globals.theme === 'auto' ? context.theme : globals.theme;
            root.dataset.panel = context.panel;
            root.dataset.theme = theme;
            root.dataset.density = globals.density === 'auto' ? context.density : globals.density;
            root.classList.toggle('dark', theme === 'dark');
            return (
                <I18nProvider locale="pt-BR">
                    <div
                        className={
                            parameters.fullPage
                                ? 'antialiased'
                                : 'mx-auto w-full max-w-5xl px-4 py-8 antialiased sm:px-8'
                        }
                    >
                        <Story />
                    </div>
                </I18nProvider>
            );
        },
    ],
};

export default preview;
