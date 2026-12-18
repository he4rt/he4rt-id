import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';
import { designTheme } from './scripts/design/vite';

export default defineConfig(({ isSsrBuild }) => ({
    lint: {
        ignorePatterns: ['public/**', 'bootstrap/ssr/**', 'storage/**', 'target/**', 'storybook-static/**'],
        options: { denyWarnings: true, typeAware: true, typeCheck: true },
    },
    fmt: {
        printWidth: 120,
        tabWidth: 4,
        singleQuote: true,
        ignorePatterns: [
            '**/*.md',
            'resources/css/theme.generated.css',
            'storybook-static/**',
            'crates/panels/panel-*/resources/views/**',
        ],
    },
    plugins: lazyPlugins(() => [
        designTheme(),
        laravel({
            input: ['crates/panels/panel-app/resources/js/app.tsx', 'crates/panels/panel-admin/resources/js/app.tsx'],
            ssr: 'crates/panels/panel-app/resources/js/app.tsx',
            refresh: ['crates/panels/panel-app/resources/views/**', 'crates/panels/panel-admin/resources/views/**'],
            detectTls: false,
        }),
        inertia({ ssr: 'crates/panels/panel-app/resources/js/app.tsx' }),
        react(),
        tailwindcss(),
    ]),
    ssr: isSsrBuild ? { noExternal: true } : undefined,
    server: {
        host: 'localhost',
        watch: { ignored: ['**/storage/**', '**/target/**'] },
    },
}));
