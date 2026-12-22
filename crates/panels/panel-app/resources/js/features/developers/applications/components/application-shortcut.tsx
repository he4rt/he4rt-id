import { ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { focusApplication } from '../focus-application';

export function ApplicationShortcut({ count }: { count: number }) {
    return (
        <Button variant="secondary" className="min-h-11 w-full lg:hidden" onPress={() => focusApplication()}>
            Ver minhas aplicações ({count}) <ArrowDown className="size-4" aria-hidden="true" />
        </Button>
    );
}
