import { buttonVariants } from '@/components/ui/button';
import { Link } from '@inertiajs/react';
import { useRef } from 'react';

type AuthLinkProps = {
    href: string;
    children: string;
    back?: boolean;
    primary?: boolean;
};

export function AuthLink({ href, children, back, primary }: AuthLinkProps) {
    const keyboard = useRef(false);

    return (
        <Link
            href={href}
            prefetch
            onClick={(event) => {
                keyboard.current = event.detail === 0;
            }}
            onSuccess={() => {
                if (keyboard.current) document.querySelector<HTMLElement>('main h1')?.focus();
            }}
            viewTransition={(transition) => {
                document.querySelector('.account-panel')?.setAttribute('data-leaving', '');
                if (keyboard.current) {
                    if (transition.types) transition.types.add('account-instant');
                    else transition.skipTransition();
                } else if (back) {
                    transition.types?.add('account-back');
                }
            }}
            className={
                primary
                    ? buttonVariants({ fullWidth: true, size: 'lg', className: 'h-12' })
                    : '-my-2 rounded-sm py-2 text-sm font-semibold text-accent-soft-foreground underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus'
            }
        >
            {children}
        </Link>
    );
}
