import type { ReactNode } from 'react';
import { InputGroup } from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { TextField, type TextFieldProps } from '@/components/ui/text-field';
import { FieldFeedback, useField } from './field-feedback';

export type TextInputProps = Pick<
    TextFieldProps,
    | 'autoComplete'
    | 'autoFocus'
    | 'defaultValue'
    | 'inputMode'
    | 'isDisabled'
    | 'isReadOnly'
    | 'isRequired'
    | 'maxLength'
    | 'onBlur'
    | 'onChange'
    | 'type'
    | 'value'
> & {
    name: string;
    label: string;
    placeholder?: string;
    hint?: string;
    error?: string;
    action?: ReactNode;
    prefix?: ReactNode;
    suffix?: ReactNode;
};

export function TextInput({
    name,
    label,
    placeholder,
    hint,
    error,
    action,
    prefix,
    suffix,
    isReadOnly,
    onChange,
    ...props
}: TextInputProps) {
    const field = useField(name, error);

    return (
        <TextField
            {...props}
            name={name}
            isReadOnly={isReadOnly || field.processing}
            isInvalid={Boolean(field.error)}
            onChange={(value) => {
                field.clearError();
                onChange?.(value);
            }}
            validationBehavior="aria"
            variant="secondary"
            className="min-w-0 gap-1.5"
        >
            <div className="flex flex-wrap items-center justify-between gap-x-2">
                <Label className="font-semibold wrap-anywhere">{label}</Label>
                {action}
            </div>
            <InputGroup className="h-12" variant="secondary">
                {prefix && <InputGroup.Prefix className="text-muted">{prefix}</InputGroup.Prefix>}
                <InputGroup.Input placeholder={placeholder} className="h-full min-w-0 text-base" />
                {suffix && <InputGroup.Suffix className="ps-1 pe-0.5">{suffix}</InputGroup.Suffix>}
            </InputGroup>
            <FieldFeedback error={field.error} hint={hint} />
        </TextField>
    );
}
