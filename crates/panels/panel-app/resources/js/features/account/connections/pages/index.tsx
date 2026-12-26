import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { Chip } from '@/components/ui/chip';
import { IdentityLayout } from '../../../../layouts/identity-layout';
import { Applications } from '../components/applications';
import { ProductLinks } from '../../../../components/product-links';
import { RecentActivity } from '../components/recent-activity';
import type { ConnectionsPage } from '../types';

export default function Connections({ account, products, grants, activity, passwordOnly }: ConnectionsPage) {
    const Icon = passwordOnly ? ShieldAlert : ShieldCheck;

    return (
        <IdentityLayout
            account={account}
            title="Minha conta"
            securityStatus={
                <Chip size="md" color={passwordOnly ? 'warning' : 'success'}>
                    <Icon aria-hidden="true" className="size-4" />
                    {passwordOnly ? 'Teste local · Somente senha' : 'Dois fatores ativos'}
                </Chip>
            }
        >
            <ProductLinks products={products} />
            <div className="mt-6 grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Applications grants={grants} activity={activity} />
                <RecentActivity activity={activity} />
            </div>
        </IdentityLayout>
    );
}
