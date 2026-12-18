import { Link } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { StatusAlert } from '@/components/feedback/status-alert';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { TeamDirectory } from '../components/team-directory';
import type { DirectoryProps } from '../types';
import { teamUrls } from '../urls';

export default function Teams({ status, ...directory }: DirectoryProps) {
    return (
        <div className="grid min-w-0 gap-6">
            <PageHeader
                title="Equipes"
                description="Busque pelo nome da equipe, pelo identificador ou pelo e-mail do proprietário."
                actions={
                    <Link href={teamUrls.create()} prefetch className={buttonVariants()}>
                        <Plus aria-hidden="true" className="size-4" />
                        Criar equipe
                    </Link>
                }
            />
            {status && <StatusAlert>{status}</StatusAlert>}
            <TeamDirectory {...directory} />
        </div>
    );
}

Teams.layout = [AdminLayout];
