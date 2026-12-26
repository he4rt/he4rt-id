import { FieldFeedback, useField } from '@/components/forms/field-feedback';
import { TextInput } from '@/components/forms/text-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { TextArea } from '@/components/ui/text-area';
import { TextField } from '@/components/ui/text-field';
import { Typography } from '@/components/ui/typography';
import { GuideLink } from '../../../../components/guide-link';
import { urls } from '../urls';
import type { Application } from '../types';

export function ProjectFields({ app }: { app?: Application }) {
    const description = useField('description');
    const publication = useField('published');

    return (
        <div className="grid min-w-0 gap-2">
            <Typography.Paragraph size="sm" color="muted" className="mb-2">
                Quem conectar o app verá os dados que você preencher. Todos os campos são opcionais.
            </Typography.Paragraph>
            <TextField
                name="description"
                defaultValue={app?.profile.description ?? ''}
                isInvalid={Boolean(description.error)}
                isReadOnly={description.processing}
                onChange={() => description.clearError()}
                validationBehavior="aria"
                maxLength={500}
                className="min-w-0 gap-1.5"
            >
                <Label className="font-semibold">Descrição</Label>
                <TextArea
                    rows={3}
                    variant="secondary"
                    className="w-full resize-y text-base"
                    placeholder="O que as pessoas podem fazer no seu app?"
                />
                <FieldFeedback error={description.error} hint="Até 500 caracteres." />
            </TextField>
            <TextInput
                name="repository_url"
                label="Repositório público"
                type="url"
                placeholder="https://github.com/comunidade/clube"
                defaultValue={app?.profile.repositoryUrl ?? ''}
                hint="Compartilhe apenas o endereço público, sem tokens."
                maxLength={2048}
            />
            <TextInput
                name="landing_url"
                label="Landing page"
                type="url"
                placeholder="https://clube.example"
                defaultValue={app?.profile.landingUrl ?? ''}
                hint="Site de apresentação do projeto, separado da URL de retorno."
                maxLength={2048}
            />
            <Checkbox
                name="published"
                value="1"
                defaultSelected={app?.published ?? false}
                isReadOnly={publication.processing}
                isInvalid={Boolean(publication.error)}
                onChange={() => publication.clearError()}
                className="min-h-11"
            >
                <Checkbox.Content>
                    <Checkbox.Control>
                        <Checkbox.Indicator />
                    </Checkbox.Control>
                    Publicar página do app
                </Checkbox.Content>
            </Checkbox>
            <FieldFeedback
                error={publication.error}
                hint="Com o app ativo, qualquer pessoa com o link poderá ver o nome, a descrição e os links acima. Desmarque e salve para tirar a página do ar."
            />
            <GuideLink href={urls.publicationGuide()}>Ver quais dados ficam públicos</GuideLink>
        </div>
    );
}
