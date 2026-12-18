import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { teamUrls } from '../urls';

export function BackToTeams() {
    return (
        <Link href={teamUrls.index()} prefetch className={buttonVariants({ variant: 'secondary' })}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Todas as equipes
        </Link>
    );
}
