import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';
import { designTheme } from './scripts/design/vite';
import { documentation } from './scripts/docs/vite';

export default defineConfig(({ isSsrBuild }) => ({
    lint: {
        ignorePatterns: [
            'public/**',
            'bootstrap/ssr/**',
            'storage/**',
            'target/**',
            'storybook-static/**',
            'packages/**',
        ],
        plugins: ['react', 'typescript', 'oxc', 'unicorn'],
        rules: {
            'react/forbid-elements': [
                'error',
                {
                    forbid: [
                        ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((element) => ({
                            element,
                            message: 'Use Typography.Heading with an explicit level.',
                        })),
                        { element: 'p', message: 'Use Typography.Paragraph.' },
                        { element: 'code', message: 'Use Typography.Code.' },
                        ...['button', 'a', 'input', 'textarea', 'select', 'label', 'form', 'hr', 'table'].map(
                            (element) => ({ element, message: 'Use a shared UI component or Inertia control.' }),
                        ),
                    ],
                },
            ],
            'no-restricted-imports': [
                'error',
                {
                    patterns: [
                        {
                            group: [
                                '@heroui/*',
                                'react-aria',
                                'react-aria/*',
                                'react-aria-components',
                                'react-aria-components/*',
                                '@react-aria/*',
                            ],
                            message: 'Import primitives from @/components/ui instead.',
                        },
                    ],
                },
            ],
        },
        overrides: [{ files: ['resources/js/components/ui/**'], rules: { 'no-restricted-imports': 'off' } }],
        options: { denyWarnings: true, typeAware: true, typeCheck: true },
    },
    fmt: {
        printWidth: 120,
        tabWidth: 4,
        singleQuote: true,
        ignorePatterns: [
            '**/*.md',
            '**/*.mdx',
            'resources/css/theme.generated.css',
            'storybook-static/**',
            'packages/**',
            'crates/panels/panel-*/resources/views/**',
        ],
    },
    plugins: lazyPlugins(() => [
        designTheme(),
        documentation(),
        laravel({
            input: [
                'crates/panels/panel-app/resources/js/app.tsx',
                'crates/panels/panel-admin/resources/js/app.tsx',
                'crates/panels/panel-docs/resources/js/app.tsx',
            ],
            ssr: 'crates/panels/panel-app/resources/js/app.tsx',
            refresh: [
                'crates/panels/panel-app/resources/views/**',
                'crates/panels/panel-admin/resources/views/**',
                'crates/panels/panel-docs/resources/views/**',
            ],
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
