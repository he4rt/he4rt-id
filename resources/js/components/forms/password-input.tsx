import { useFormContext } from '@inertiajs/react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { TextInput, type TextInputProps } from './text-input';

export type PasswordInputProps = Omit<TextInputProps, 'type' | 'prefix' | 'suffix' | 'inputMode'>;

export function PasswordInput({ label, autoComplete = 'current-password', ...props }: PasswordInputProps) {
    const form = useFormContext();
    const [visible, setVisible] = useState(false);
    const Visibility = visible ? EyeOff : Eye;

    return (
        <TextInput
            {...props}
            label={label}
            type={visible ? 'text' : 'password'}
            autoComplete={autoComplete}
            prefix={<LockKeyhole aria-hidden="true" className="size-4" />}
            suffix={
                <Button
                    type="button"
                    isIconOnly
                    variant="ghost"
                    isDisabled={props.isDisabled || form?.processing}
                    preventFocusOnPress
                    aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}
                    onPress={() => setVisible(!visible)}
                    className="button-inset size-11 text-foreground/65"
                >
                    <Visibility aria-hidden="true" className="size-5" />
                </Button>
            }
        />
    );
}
