import { Access } from '../components/access';
import { Entries } from '../components/entries';
import { Hero } from '../components/hero';
import { ProgramLayout } from '../components/program-layout';
import type { ProgramPage } from '../types';

export default function Show({ product, member, notice, demonstration }: ProgramPage) {
    return (
        <ProgramLayout product={product} member={member} notice={notice} demonstration={demonstration}>
            <Hero product={product} member={member} />
            <div className="mt-8 grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,13fr)_minmax(0,7fr)] lg:gap-12">
                <Entries product={product} member={member} />
                <Access product={product} member={member} demonstration={demonstration} />
            </div>
        </ProgramLayout>
    );
}
