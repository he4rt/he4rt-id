import '@/../css/app.css';
import { createInertiaApp } from '@inertiajs/react';

import { findPage } from '@/lib/pages';
import { reloadOnRestart } from '@/lib/reload-on-restart';

const pages = import.meta.glob('./features/**/pages/*.tsx');

void createInertiaApp({
    serverHead: true,
    resolve: (name) => findPage(pages, name),
    progress: {
        color: 'var(--accent)',
    },
});

reloadOnRestart();
