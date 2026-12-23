import { resolve } from 'node:path';
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
    stories: ['../resources/stories/**/*.stories.tsx'],
    framework: {
        name: '@storybook/react-vite',
        options: { builder: { viteConfigPath: resolve('.storybook/vite.config.ts') } },
    },
    addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
    typescript: { reactDocgen: false },
    // Amp sets PUBLIC_URL when it serves the catalog through a portal.
    core: { allowedHosts: process.env.PUBLIC_URL ? [new URL(process.env.PUBLIC_URL).hostname] : [] },
};

export default config;
