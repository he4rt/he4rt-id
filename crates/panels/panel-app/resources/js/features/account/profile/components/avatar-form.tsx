import { ErrorMessage } from '@/components/ui/error-message';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { RadioGroup } from '@/components/ui/radio-group';
import { FormSection } from '@/components/forms/form-section';
import { SubmitButton } from '@/components/forms/submit-button';
import { Form, router } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { IdentityAvatar } from '../../../../components/identity-avatar';
import type { AccountPage } from '../../../../lib/types';
import { profileUrls } from '../urls';

const options = [
    { key: null, label: 'Inicial' },
    { key: 'heart', label: 'Coração' },
    { key: 'code', label: 'Código' },
    { key: 'rocket', label: 'Foguete' },
    { key: 'cat', label: 'Gato' },
] as const;

export function AvatarForm({ account }: AccountPage) {
    return (
        <FormSection title="Avatar" description="Escolha como sua conta aparece na central da He4rt.">
            <Form method="put" action={profileUrls.avatar()} onSuccess={() => router.flushAll()}>
                {({ errors, processing }) => (
                    <>
                        <RadioGroup
                            name="avatar"
                            defaultValue={account.avatar ?? 'initials'}
                            isDisabled={processing}
                            isInvalid={!!errors.avatar}
                            isRequired
                        >
                            <Label>Ícone do perfil</Label>
                            <div className="flex flex-wrap gap-3 py-2">
                                {options.map(({ key, label }) => (
                                    <Radio
                                        key={label}
                                        value={key ?? 'initials'}
                                        aria-label={label}
                                        className="group relative grid size-11 place-items-center rounded-full bg-default data-[selected]:bg-accent/15 data-[selected]:text-accent data-[selected]:ring-2 data-[selected]:ring-accent data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-4 data-[focus-visible]:outline-focus"
                                    >
                                        <Radio.Content className="relative grid size-11 place-items-center">
                                            <span title={label}>
                                                <IdentityAvatar name={account.name} avatar={key} />
                                            </span>
                                            <Check
                                                aria-hidden="true"
                                                className="absolute -right-0.5 -bottom-0.5 hidden size-4 rounded-full bg-accent p-0.5 text-accent-foreground group-data-[selected]:block"
                                            />
                                        </Radio.Content>
                                    </Radio>
                                ))}
                            </div>
                            {errors.avatar && <ErrorMessage role="alert">{errors.avatar}</ErrorMessage>}
                        </RadioGroup>
                        <SubmitButton className="mt-4 h-11 w-full sm:w-auto" pendingLabel="Salvando">
                            Salvar avatar
                        </SubmitButton>
                    </>
                )}
            </Form>
        </FormSection>
    );
}
