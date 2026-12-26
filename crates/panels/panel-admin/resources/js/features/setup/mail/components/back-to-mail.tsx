import { useListOrigin } from '@/hooks/use-list-origin';
import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { mailUrls } from '../urls';

export function BackToMail() {
    const { fromList, restoreOrigin } = useListOrigin();
    return (
        <Link
            onBefore={restoreOrigin}
            prefetch
            href={mailUrls.index()}
            className={buttonVariants({ variant: 'secondary' })}
        >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {fromList ? 'Voltar aos resultados' : 'Todos os e-mails'}
        </Link>
    );
}
