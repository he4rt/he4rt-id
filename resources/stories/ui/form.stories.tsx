import type { Meta, StoryObj } from '@storybook/react-vite';
import { AtSign } from 'lucide-react';
import { useState } from 'react';
import { expect } from 'storybook/test';
import { Button } from '@/components/ui/button';
import { Description } from '@/components/ui/description';
import { EmptyState } from '@/components/ui/empty-state';
import { FieldError } from '@/components/ui/field-error';
import { Fieldset } from '@/components/ui/fieldset';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { InputGroup } from '@/components/ui/input-group';
import { InputOTP } from '@/components/ui/input-otp';
import { Label } from '@/components/ui/label';
import { NumberField } from '@/components/ui/number-field';
import { SearchField } from '@/components/ui/search-field';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import { Typography } from '@/components/ui/typography';

const meta = { title: 'Primitivos/Formulários' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Profile: Story = {
    name: 'Form · Fieldset, Label, Input e TextArea',
    render: function ProfileForm() {
        const [status, setStatus] = useState('');
        return (
            <Form
                className="w-full max-w-md"
                onReset={() => setStatus('')}
                onSubmit={(event) => {
                    event.preventDefault();
                    setStatus('Perfil atualizado.');
                }}
            >
                <Fieldset onChange={() => setStatus('')}>
                    <Fieldset.Legend>Perfil público</Fieldset.Legend>
                    <Description>Escolha o que sua equipe vai ver.</Description>
                    <Fieldset.Group>
                        <TextField
                            name="name"
                            isRequired
                            validate={(value) => (value.trim().length < 3 ? 'Informe pelo menos três letras.' : null)}
                        >
                            <Label>Nome</Label>
                            <Input className="text-base" placeholder="Lia Martins" />
                            <div className="min-h-6">
                                <FieldError />
                            </div>
                        </TextField>
                        <TextField name="bio">
                            <Label>Sobre mim</Label>
                            <TextArea className="text-base" placeholder="Como você participa do projeto?" rows={3} />
                        </TextField>
                    </Fieldset.Group>
                    <Fieldset.Actions>
                        <Button type="submit">Salvar</Button>
                        <Button type="reset" variant="secondary">
                            Limpar
                        </Button>
                    </Fieldset.Actions>
                </Fieldset>
                <Typography.Paragraph size="sm" className="min-h-6">
                    <output>{status}</output>
                </Typography.Paragraph>
            </Form>
        );
    },
    play: async ({ canvas, userEvent }) => {
        const save = canvas.getByRole('button', { name: 'Salvar' });
        await userEvent.click(save);
        await expect(await canvas.findByText('Informe pelo menos três letras.')).toBeVisible();
        await userEvent.type(canvas.getByRole('textbox', { name: /Nome/ }), 'Lia Martins');
        await userEvent.click(save);
        await expect(await canvas.findByText('Perfil atualizado.')).toBeVisible();
        await userEvent.click(canvas.getByRole('button', { name: 'Limpar' }));
    },
};
export const Validation: Story = {
    name: 'TextField · Description e FieldError',
    render: function ValidateEmail() {
        const [email, setEmail] = useState('lia@');
        const invalid = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        return (
            <TextField className="max-w-sm" type="email" value={email} isInvalid={invalid} onChange={setEmail}>
                <Label>E-mail de recuperação</Label>
                <Input className="text-base" />
                <div className="min-h-6">
                    <Description>Usado para redefinir sua senha.</Description>
                    <FieldError>Use um endereço como lia@exemplo.com.</FieldError>
                </div>
            </TextField>
        );
    },
};
export const Handle: Story = {
    name: 'InputGroup · Prefixo e sufixo',
    render: () => (
        <TextField className="max-w-sm">
            <Label>Identificador da conta</Label>
            <InputGroup>
                <InputGroup.Prefix>
                    <AtSign className="size-4" />
                </InputGroup.Prefix>
                <InputGroup.Input className="min-w-0 text-base" placeholder="lia" />
                <InputGroup.Suffix>.equipe</InputGroup.Suffix>
            </InputGroup>
        </TextField>
    ),
};
export const Pin: Story = {
    name: 'InputOTP · Verificação',
    render: function Verification() {
        const [pin, setPin] = useState('');
        return (
            <div className="grid justify-items-start gap-3">
                <Label htmlFor="pin">Código de verificação</Label>
                <InputOTP
                    id="pin"
                    value={pin}
                    onChange={setPin}
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="one-time-code"
                >
                    <InputOTP.Group>
                        <InputOTP.Slot index={0} />
                        <InputOTP.Slot index={1} />
                        <InputOTP.Slot index={2} />
                    </InputOTP.Group>
                    <InputOTP.Separator />
                    <InputOTP.Group>
                        <InputOTP.Slot index={3} />
                        <InputOTP.Slot index={4} />
                        <InputOTP.Slot index={5} />
                    </InputOTP.Group>
                </InputOTP>
                <Typography.Paragraph size="sm" color="muted">
                    <output>{pin.length === 6 ? 'Código completo.' : 'Digite ou cole os seis dígitos.'}</output>
                </Typography.Paragraph>
            </div>
        );
    },
};
export const Quantity: Story = {
    name: 'NumberField · Limites e passo',
    render: () => (
        <NumberField defaultValue={10} step={5} minValue={5} maxValue={50} className="max-w-xs">
            <Label>Linhas por página</Label>
            <NumberField.Group>
                <NumberField.DecrementButton />
                <NumberField.Input className="min-w-0 text-base" />
                <NumberField.IncrementButton />
            </NumberField.Group>
            <Description>De 5 a 50 linhas, em grupos de 5.</Description>
        </NumberField>
    ),
};
const accounts = ['Ana Silva', 'Lia Martins', 'Rafael Castro'];
export const Search: Story = {
    name: 'SearchField · Busca e estado vazio',
    render: function AccountSearch() {
        const [search, setSearch] = useState('');
        const matches = accounts.filter((name) => name.toLowerCase().includes(search.trim().toLowerCase()));
        return (
            <div className="grid max-w-sm gap-3">
                <SearchField value={search} onChange={setSearch}>
                    <Label>Buscar na equipe</Label>
                    <SearchField.Group>
                        <SearchField.SearchIcon />
                        <SearchField.Input className="min-w-0 flex-1 text-base" placeholder="Nome da pessoa" />
                        <SearchField.ClearButton aria-label="Limpar busca" />
                    </SearchField.Group>
                </SearchField>
                <div aria-live="polite" className="min-h-32">
                    {matches.length ? (
                        <ul className="divide-y divide-border">
                            {matches.map((name) => (
                                <li key={name} className="py-2">
                                    <Typography.Paragraph size="sm">{name}</Typography.Paragraph>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <EmptyState>Nenhuma pessoa encontrada.</EmptyState>
                    )}
                </div>
            </div>
        );
    },
    play: async ({ canvas, userEvent }) => {
        const input = canvas.getByRole('searchbox');
        await userEvent.type(input, 'xyz');
        await expect(canvas.getByText('Nenhuma pessoa encontrada.')).toBeVisible();
        await userEvent.clear(input);
        await expect(canvas.getByText('Lia Martins')).toBeVisible();
    },
};
