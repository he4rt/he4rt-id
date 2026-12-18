import './preview.css';
import type { Preview } from '@storybook/react-vite';
import { I18nProvider } from '@/components/ui/i18n';

const preview: Preview = {
    globalTypes: {
        theme: {
            description: 'Modo de cor',
            toolbar: {
                icon: 'paintbrush',
                dynamicTitle: true,
                items: [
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
                    { value: 'comfortable', title: 'Confortável' },
                    { value: 'compact', title: 'Compacta' },
                ],
            },
        },
    },
    initialGlobals: { theme: 'light', density: 'comfortable' },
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
            root.dataset.theme = globals.theme;
            root.dataset.density = globals.density;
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
