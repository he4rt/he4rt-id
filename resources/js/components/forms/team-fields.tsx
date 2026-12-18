import { Check } from 'lucide-react';
import { useState } from 'react';
import { TeamAvatar, teamColors } from '@/components/data-display/team-avatar';
import { ErrorMessage } from '@/components/ui/error-message';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { RadioGroup } from '@/components/ui/radio-group';
import { Typography } from '@/components/ui/typography';
import { TextInput } from './text-input';

type Props = {
    team?: { name: string; slug: string; color: string };
    errors: Record<string, string>;
    disabled?: boolean;
};

function suggestSlug(name: string) {
    return name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 63)
        .replace(/^-|-$/g, '');
}

export function TeamFields({ team, errors, disabled }: Props) {
    const [name, setName] = useState(team?.name ?? '');
    const [slug, setSlug] = useState(team?.slug);
    const [color, setColor] = useState(team?.color ?? 'blue');
    const identifier = slug ?? suggestSlug(name);
    return (
        <div className="grid min-w-0 gap-5">
            <TextInput
                label="Nome da equipe"
                name="name"
                value={name}
                onChange={setName}
                error={errors.name}
                isRequired
                maxLength={80}
                isDisabled={disabled}
                placeholder="Ex. Estúdio Aurora"
                autoComplete="organization"
            />
            <TextInput
                label="Identificador"
                name="slug"
                value={identifier}
                onChange={setSlug}
                error={errors.slug}
                isRequired
                maxLength={63}
                isDisabled={disabled}
                placeholder="estudio-aurora"
                autoComplete="off"
                hint="Use de 2 a 63 caracteres com letras minúsculas, números e hífens."
            />
            <RadioGroup
                name="color"
                value={color}
                onChange={setColor}
                isInvalid={Boolean(errors.color)}
                isDisabled={disabled}
                isRequired
                validationBehavior="aria"
            >
                <Label>Cor da equipe</Label>
                <div className="flex flex-wrap gap-1">
                    {Object.entries(teamColors).map(([value, label]) => (
                        <Radio
                            key={value}
                            value={value}
                            aria-label={label}
                            className="grid size-11 place-items-center rounded-full data-[selected]:ring-2 data-[selected]:ring-foreground data-[focus-visible]:outline-2 data-[focus-visible]:outline-offset-2 data-[focus-visible]:outline-focus"
                        >
                            <Radio.Content>
                                <span
                                    data-team-color={value}
                                    className="team-color grid size-8 place-items-center rounded-full"
                                    title={label}
                                >
                                    {value === color && <Check aria-hidden="true" className="size-4" />}
                                </span>
                            </Radio.Content>
                        </Radio>
                    ))}
                </div>
                {errors.color && <ErrorMessage role="alert">{errors.color}</ErrorMessage>}
            </RadioGroup>
            <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-3">
                <TeamAvatar team={{ name, color }} />
                <div className="min-w-0">
                    <Typography.Paragraph weight="semibold" size="sm" truncate>
                        {name.trim() || 'Sua equipe'}
                    </Typography.Paragraph>
                    <Typography.Paragraph color="muted" size="xs" truncate>
                        {identifier || 'identificador'}
                    </Typography.Paragraph>
                </div>
            </div>
        </div>
    );
}
