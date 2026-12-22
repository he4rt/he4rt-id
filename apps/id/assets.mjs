import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { home } from './settings.mjs';
import { landing } from './views.mjs';
import { pass } from './pass.mjs';

const assets = join(home, 'assets');
mkdirSync(assets, { recursive: true, mode: 0o700 });
writeFileSync(join(assets, 'index.html'), landing());
writeFileSync(join(assets, 'identity-pass.svg'), pass);
for (const path of ['identity.js', 'identity.css']) copyFileSync(new URL(path, import.meta.url), join(assets, path));
copyFileSync(
    new URL('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', import.meta.url),
    join(assets, 'identity.woff2'),
);
