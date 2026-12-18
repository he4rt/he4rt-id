import { useFormContext } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

export type SubmitButtonProps = Pick<
    ButtonProps,
    'fullWidth' | 'isDisabled' | 'name' | 'size' | 'value' | 'variant'
> & {
    children: string;
    className?: string;
    processing?: boolean;
    pendingLabel?: string;
    icon?: ReactNode;
    iconPosition?: 'start' | 'end';
};

export function SubmitButton({
    children,
    className,
    isDisabled,
    processing,
    pendingLabel = 'Enviando',
    icon,
    iconPosition = 'end',
    ...props
}: SubmitButtonProps) {
    const form = useFormContext();
    const pending = processing ?? form?.processing;
    const indicator = pending ? (
        <Spinner size="sm" color="current" aria-label={pendingLabel} className={icon ? undefined : 'absolute end-2'} />
    ) : (
        icon
    );

    return (
        <Button
            {...props}
            type="submit"
            isDisabled={isDisabled || pending || form?.processing}
            isPending={pending}
            className={`${icon ? '' : 'relative px-8'} ${className ?? ''}`}
        >
            {iconPosition === 'start' && indicator}
            {children}
            {iconPosition === 'end' && indicator}
        </Button>
    );
}
