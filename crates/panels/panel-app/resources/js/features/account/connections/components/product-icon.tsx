import { AudioLines, CodeXml, GraduationCap, LayoutGrid } from 'lucide-react';

export function ProductIcon({ clientId }: { clientId: string }) {
    const Icon =
        clientId === 'academy'
            ? GraduationCap
            : clientId === 'conf'
              ? AudioLines
              : clientId === 'developers'
                ? CodeXml
                : LayoutGrid;
    return (
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
            <Icon className="size-5" aria-hidden="true" />
        </span>
    );
}
