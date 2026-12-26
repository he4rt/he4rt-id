import { PanelLayout } from '../../../../layouts/panel-layout';
import { TokenForm } from '../components/token-form';
import { TokenList } from '../components/token-list';
import type { TokensPage } from '../types';

export default function Tokens({ account, tokens }: TokensPage) {
    return (
        <PanelLayout account={account} title="Tokens pessoais">
            <div className="grid grid-cols-1 gap-6">
                <TokenForm />
                <TokenList tokens={tokens} />
            </div>
        </PanelLayout>
    );
}
