import { usePage } from '@inertiajs/react';
import { ArrowLeft, Flag, LayoutDashboard, Mail, Users } from 'lucide-react';
import type { ReactNode } from 'react';

import { PanelSidebar } from '@/components/navigation/panel-sidebar';
import { adminUrls } from '../lib/urls';

const sections = [
    { label: 'Visão geral', href: adminUrls.home(), icon: LayoutDashboard },
    { label: 'Equipes', href: adminUrls.teams(), icon: Users },
    { label: 'E-mails', href: adminUrls.mail(), icon: Mail },
    { label: 'Feature flags', href: adminUrls.featureFlags(), icon: Flag },
];

export function AdminLayout({ children }: { children: ReactNode }) {
    const {
        url,
        props: { name },
    } = usePage<{ name: string }>();

    const path = url.split('?')[0];
    const current = sections.find(({ href }) => href !== adminUrls.home() && path.startsWith(`${href}/`));

    return (
        <div className="min-h-dvh lg:flex">
            <PanelSidebar
                name={name}
                label="Administração"
                current={current?.href ?? path}
                items={sections}
                footer={{ label: 'Voltar ao painel', href: adminUrls.panel(), icon: ArrowLeft, native: true }}
            />
            <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 sm:px-8 sm:py-10 xl:px-16 xl:py-14">
                {children}
            </main>
        </div>
    );
}
