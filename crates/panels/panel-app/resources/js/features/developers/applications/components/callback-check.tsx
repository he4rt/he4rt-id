import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TextField } from '@/components/ui/text-field';
import { Typography } from '@/components/ui/typography';
import { GuideLink } from '../../../../components/guide-link';
import { urls } from '../urls';

function difference(expected: string, actual: string) {
    if (actual === expected) return '';
    if (actual !== actual.trim()) return 'Remova os espaços antes ou depois da URL.';
    if (actual.includes('?') || actual.includes('#')) return 'Cole só a URL configurada, sem parâmetros nem fragmento.';
    const candidate = URL.parse(actual);
    if (!candidate) return 'Informe a URL completa, incluindo http:// ou https://.';
    if (candidate.username || candidate.password) return 'Use um endereço sem credenciais.';
    const registered = new URL(expected);
    if (registered.protocol !== candidate.protocol)
        return `O cadastro usa ${registered.protocol}// no começo do endereço.`;
    if (registered.hostname !== candidate.hostname) return 'O domínio é diferente do cadastrado.';
    if (registered.port !== candidate.port) return 'A porta é diferente da cadastrada.';
    if (expected + '/' === actual || actual + '/' === expected) return 'Confira a barra no fim do endereço.';
    if (registered.pathname !== candidate.pathname)
        return 'O caminho é diferente. Confira também maiúsculas e minúsculas.';
    return 'A grafia precisa ser idêntica à da URL cadastrada.';
}

export function CallbackCheck({ callback }: { callback: string }) {
    const [value, setValue] = useState('');
    const issue = value && difference(callback, value);
    return (
        <div className="mt-4 grid gap-1">
            <TextField value={value} onChange={setValue} isInvalid={Boolean(issue)} className="min-w-0">
                <Label>Conferir URL de retorno</Label>
                <Input
                    placeholder="Cole a URL configurada no servidor"
                    autoComplete="off"
                    spellCheck={false}
                    inputMode="url"
                    maxLength={1024}
                    className="min-h-11 min-w-0 text-base md:text-sm"
                />
            </TextField>
            <Typography.Paragraph
                role="status"
                size="sm"
                className={issue ? 'text-danger' : value ? 'text-success' : 'text-muted'}
            >
                {!value
                    ? 'Comparação local, sem enviar a URL. Não cole códigos ou segredos.'
                    : issue || 'A URL corresponde exatamente ao cadastro.'}
            </Typography.Paragraph>
            <GuideLink href={urls.compareGuide()}>Comparar com a configuração local</GuideLink>
        </div>
    );
}
