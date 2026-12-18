import { I18nProvider } from '@/components/ui/i18n';
import { Label } from '@/components/ui/label';
import { NumberField, type NumberFieldProps } from '@/components/ui/number-field';
import { FieldFeedback, useField } from './field-feedback';

export type MoneyInputProps = Pick<
    NumberFieldProps,
    'defaultValue' | 'value' | 'isDisabled' | 'isReadOnly' | 'isRequired' | 'minValue' | 'maxValue' | 'onChange'
> & {
    name: string;
    label: string;
    hint?: string;
    error?: string;
};

export function MoneyInput({ name, label, hint, error, isReadOnly, onChange, ...props }: MoneyInputProps) {
    const field = useField(name, error);

    return (
        <I18nProvider locale="pt-BR">
            <NumberField
                {...props}
                name={name}
                formatOptions={{ style: 'currency', currency: 'BRL' }}
                step={0.01}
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
                <Label className="font-semibold wrap-anywhere">{label}</Label>
                <NumberField.Group className="h-12">
                    <NumberField.Input placeholder="R$ 0,00" className="h-full text-base tabular-nums" />
                </NumberField.Group>
                <FieldFeedback error={field.error} hint={hint} />
            </NumberField>
        </I18nProvider>
    );
}
