import { useEffect, useRef, useState } from 'react';
import { FormFields } from '@/components/forms/form-fields';
import { SubmitButton } from '@/components/forms/submit-button';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TextField } from '@/components/ui/text-field';
import { finishVerification, verificationError } from '../../../../lib/verification';

type RecoveryFormProps = {
    url: string;
    onVerified: () => void;
    onCancel: () => void;
};

export function RecoveryForm({ url, onVerified, onCancel }: RecoveryFormProps) {
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const request = useRef<AbortController | null>(null);

    useEffect(() => () => request.current?.abort(), []);

    async function submit() {
        if (request.current) return;
        if (!code.trim()) {
            setError('Informe um código de recuperação.');
            return;
        }
        request.current = new AbortController();
        const { signal } = request.current;
        setPending(true);
        setError('');
        try {
            await finishVerification(url, { code }, signal);
            onVerified();
        } catch (cause) {
            if (signal.aborted) return;
            setError(verificationError(cause, 'Código inválido ou já utilizado. Confira os caracteres ou use outro.'));
            setPending(false);
            request.current = null;
        }
    }

    return (
        <Form
            className="grid gap-3"
            onSubmit={(event) => {
                event.preventDefault();
                void submit();
            }}
        >
            <FormFields focusError={Boolean(error)}>
                <TextField
                    value={code}
                    onChange={(value) => {
                        setCode(value);
                        setError('');
                    }}
                    isInvalid={Boolean(error)}
                    isDisabled={pending}
                    validationBehavior="aria"
                >
                    <Label>Código de recuperação</Label>
                    <Input
                        autoFocus
                        placeholder="xxxx-xxxx-xxxx-xxxx"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={64}
                        className="min-h-12 font-mono text-base"
                    />
                    <div className="min-h-5" role="alert">
                        {error && <ErrorMessage>{error}</ErrorMessage>}
                    </div>
                </TextField>
            </FormFields>
            <SubmitButton fullWidth size="lg" className="h-12" processing={pending} isDisabled={pending}>
                Usar código
            </SubmitButton>
            <Button
                type="button"
                variant="ghost"
                fullWidth
                className="min-h-11"
                isDisabled={pending}
                onPress={onCancel}
            >
                Voltar aos outros métodos
            </Button>
        </Form>
    );
}
