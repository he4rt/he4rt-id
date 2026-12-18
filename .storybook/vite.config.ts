import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { designTheme } from '../scripts/design/vite';

export default defineConfig({
    publicDir: false,
    optimizeDeps: {
        include: [
            'react-aria-components',
            '@heroui/react',
            '@internationalized/date',
            '@inertiajs/react',
            'lucide-react',
        ],
    },
    resolve: { alias: { '@': resolve('resources/js') } },
    plugins: [designTheme(), tailwindcss()],
});
