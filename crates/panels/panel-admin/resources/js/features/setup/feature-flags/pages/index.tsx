import { PageHeader } from '@/components/layouts/page-header';
import { AdminLayout } from '../../../../layouts/admin-layout';
import { FlagList } from '../components/flag-list';
import { RecentChanges } from '../components/recent-changes';
import type { FeatureFlagsProps } from '../types';

export default function FeatureFlags({ changes, ...props }: FeatureFlagsProps) {
    return (
        <>
            <PageHeader
                title="Feature flags"
                description="Controle recursos para todos, uma conta ou uma equipe. Ao restaurar o padrão, o próximo acesso recalcula a flag."
            />
            <FlagList {...props} />
            <RecentChanges changes={changes} />
        </>
    );
}

FeatureFlags.layout = [AdminLayout];
