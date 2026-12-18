import { useFormContext } from '@inertiajs/react';
import { type ReactNode, useEffect, useRef } from 'react';

export function FormFields({ children, focusError }: { children: ReactNode; focusError?: boolean }) {
    const fields = useRef<HTMLDivElement>(null);
    const form = useFormContext();
    const shouldFocus = focusError ?? (!form?.processing && form?.hasErrors);

    useEffect(() => {
        if (shouldFocus) {
            fields.current
                ?.querySelector<HTMLElement>(
                    ':is(input, textarea, select, button, [tabindex])[aria-invalid="true"]:not(:disabled)',
                )
                ?.focus();
        }
    }, [shouldFocus]);

    return <div ref={fields}>{children}</div>;
}
