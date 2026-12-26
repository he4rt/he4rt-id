import { ArrowUpRight, CodeXml, Globe } from 'lucide-react';
import { Link } from '@/components/ui/link';
import type { ProjectInfo } from '../lib/types';

export function ProjectLinks({ repositoryUrl, landingUrl }: Pick<ProjectInfo, 'repositoryUrl' | 'landingUrl'>) {
    const links = [
        { label: 'Visitar site', href: landingUrl, icon: Globe },
        { label: 'Repositório', href: repositoryUrl, icon: CodeXml },
    ];
    return links.map(
        ({ label, href, icon: Icon }) =>
            href && (
                <Link
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className="min-h-11 min-w-0 max-w-full gap-2 text-sm text-accent"
                    title={href}
                >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="shrink-0">{label}</span>
                    <span className="truncate text-muted">{new URL(href).host}</span>
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
            ),
    );
}
