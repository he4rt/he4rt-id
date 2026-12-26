import { Form, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { FormFields } from '@/components/forms/form-fields';
import { FormSection } from '@/components/forms/form-section';
import { SubmitButton } from '@/components/forms/submit-button';
import { TextInput } from '@/components/forms/text-input';
import { Button } from '@/components/ui/button';
import { CopyValue } from '../../../../components/copy-value';
import { profileUrls } from '../urls';

function dismiss() {
    router.flash('personalToken', null);
}

function IssuedToken({ value }: { value: string }) {
    const region = useRef<HTMLDivElement>(null);
    const [revealed, setRevealed] = useState(false);
    useEffect(() => {
        region.current?.focus();
        window.addEventListener('pagehide', dismiss);
        return () => window.removeEventListener('pagehide', dismiss);
    }, []);
    return (
        <FormSection
            title="Guarde seu token"
            description="Copie o token agora e guarde-o em um lugar seguro. Ao sair desta tela, você não poderá vê-lo novamente."
        >
            <div
                ref={region}
                tabIndex={-1}
                aria-label="Token criado"
                role="group"
                className="rounded-lg outline-offset-4 outline-accent"
            >
                <CopyValue label="Token pessoal" id="personal-token" value={value} masked={!revealed}>
                    <Button
                        variant="ghost"
                        className="min-h-11"
                        aria-controls="personal-token"
                        aria-expanded={revealed}
                        onPress={() => setRevealed(!revealed)}
                    >
                        {revealed ? 'Ocultar' : 'Mostrar'}
                    </Button>
                </CopyValue>
                <Button variant="secondary" className="mt-4 min-h-11 w-full sm:w-auto" onPress={dismiss}>
                    Já salvei
                </Button>
            </div>
        </FormSection>
    );
}

export function TokenForm() {
    const { personalToken } = usePage().flash;
    if (typeof personalToken === 'string') return <IssuedToken value={personalToken} />;
    return (
        <FormSection
            title="Criar token"
            description="Por 30 dias, quem tiver o token poderá consultar seu nome e ID em GET /api/me com a permissão account:read."
        >
            <Form
                action={profileUrls.tokens()}
                method="post"
                noValidate
                resetOnSuccess
                onSuccess={() => router.flushAll()}
            >
                <FormFields>
                    <TextInput
                        name="name"
                        label="Nome do token"
                        placeholder="Ex. CLI do notebook"
                        maxLength={60}
                        isRequired
                    />
                </FormFields>
                <SubmitButton pendingLabel="Criando" className="mt-2 min-h-11 w-full sm:w-auto">
                    Criar token
                </SubmitButton>
            </Form>
        </FormSection>
    );
}
