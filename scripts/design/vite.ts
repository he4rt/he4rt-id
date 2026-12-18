import type { Plugin } from 'vite';
import { buildTheme, designPath } from './theme.ts';

export function designTheme(): Plugin {
    return {
        name: 'design-md',
        buildStart() {
            buildTheme();
        },
        configureServer(server) {
            server.watcher.add(designPath);
        },
        handleHotUpdate({ file }) {
            if (file === designPath) {
                buildTheme();
                // Vite watches the imported stylesheet and applies its CSS update.
                return [];
            }
        },
    };
}
