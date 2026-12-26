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
                    className="min-h-11 w-full min-w-0 justify-start gap-2 rounded-none text-sm text-accent"
                >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span className="shrink-0">{label}</span>
                    <span title={href} className="ms-auto min-w-0 text-end whitespace-normal text-muted wrap-anywhere">
                        {new URL(href).host}
                    </span>
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
            ),
    );
}
