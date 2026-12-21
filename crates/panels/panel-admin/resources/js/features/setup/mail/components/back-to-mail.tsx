import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { mailUrls } from '../urls';

export function BackToMail() {
    return (
        <Link prefetch href={mailUrls.index()} className={buttonVariants({ variant: 'secondary' })}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Todos os e-mails
        </Link>
    );
}
