import { useListOrigin } from '@/hooks/use-list-origin';
import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { teamUrls } from '../urls';

export function BackToTeams() {
    const { fromList, restoreOrigin } = useListOrigin();
    return (
        <Link
            onBefore={restoreOrigin}
            href={teamUrls.index()}
            prefetch
            className={buttonVariants({ variant: 'secondary' })}
        >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {fromList ? 'Voltar aos resultados' : 'Todas as equipes'}
        </Link>
    );
}
