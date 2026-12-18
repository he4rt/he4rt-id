import { buttonVariants } from '@heroui/react';
import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { FlagList } from '../components/flag-list';
import { RecentChanges } from '../components/recent-changes';
import { flagUrls } from '../urls';
import type { FeatureFlagsProps } from '../types';

export default function FeatureFlags({ name, changes, ...props }: FeatureFlagsProps) {
    return (
        <main className="mx-auto min-h-dvh max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
            <Link prefetch className={buttonVariants({ variant: 'ghost' })} href={flagUrls.home()}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Voltar à administração
            </Link>
            <p className="mt-8 truncate text-sm text-muted" title={name}>
                {name}
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Feature flags</h1>
            <p className="mt-2 text-sm text-muted">
                Controle recursos para todos ou para uma conta. Ao restaurar o padrão, o próximo acesso recalcula a
                flag.
            </p>
            <FlagList {...props} />
            <RecentChanges changes={changes} />
        </main>
    );
}
