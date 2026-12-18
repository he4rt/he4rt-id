import { useFormContext } from '@inertiajs/react';
import { Description } from '@/components/ui/description';
import { FieldError } from '@/components/ui/field-error';

type Feedback = {
    hint?: string;
    error?: string;
};

export function useField(name: string, error?: string) {
    const form = useFormContext();
    const serverError = form?.errors[name];

    return {
        error: error ?? serverError,
        processing: form?.processing,
        clearError() {
            if (serverError) form?.clearErrors(name);
        },
    };
}

export function FieldFeedback({ hint, error }: Feedback) {
    return (
        <div className="flex min-h-5 items-start wrap-anywhere" aria-live="polite">
            {error ? (
                <FieldError className="px-0">{error}</FieldError>
            ) : (
                hint && <Description className="px-0">{hint}</Description>
            )}
        </div>
    );
}
