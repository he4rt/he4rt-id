import { ProjectLinks } from '../../../../components/project-links';
import { PublicLayout } from '../../../../layouts/public-layout';
import { Card } from '@/components/ui/card';
import { Typography } from '@/components/ui/typography';
import type { PublicApplication } from '../types';

export default function PublicApp({ appName, profile, sandbox }: PublicApplication) {
    const links = profile.landingUrl || profile.repositoryUrl;
    return (
        <PublicLayout
            eyebrow={sandbox ? 'App em ambiente de teste' : 'App da comunidade'}
            title={appName}
            description={profile.description ?? 'Aplicação que usa o He4rt ID para login.'}
            aside={
                <Card className="min-w-0 gap-3 border border-border p-6 shadow-none md:ms-6">
                    <Typography.Heading level={2}>{links ? 'Conheça o projeto' : 'Sobre o login'}</Typography.Heading>
                    {links && (
                        <div className="grid min-w-0 grid-cols-1 divide-y divide-border">
                            <ProjectLinks {...profile} />
                        </div>
                    )}
                    <Typography.Paragraph size="sm" color="muted">
                        {links
                            ? 'O responsável pelo app forneceu estes links. Confira o domínio antes de continuar.'
                            : 'Este app usa o He4rt ID para autenticar membros. A senha fica com a He4rt.'}
                    </Typography.Paragraph>
                </Card>
            }
        />
    );
}
