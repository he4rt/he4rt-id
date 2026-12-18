import { resolve } from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig, mergeConfig } from 'vitest/config';
import preview from './.storybook/vite.config';

export default mergeConfig(
    preview,
    defineConfig({
        plugins: [storybookTest({ configDir: resolve('.storybook') })],
        test: {
            name: 'storybook',
            browser: {
                enabled: true,
                headless: true,
                provider: playwright(),
                instances: [{ browser: 'chromium' }],
            },
        },
    }),
);
