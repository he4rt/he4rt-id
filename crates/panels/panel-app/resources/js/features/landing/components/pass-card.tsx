import { useId } from 'react';

export function PassCard({ className }: { className?: string }) {
    const id = useId();
    return (
        <svg aria-hidden="true" className={className} viewBox="0 0 160 100" fill="none">
            <defs>
                <linearGradient id={id} x2=".95" y2=".9">
                    <stop className="pass-light" />
                    <stop offset=".45" className="pass-body" />
                    <stop offset="1" className="pass-deep" />
                </linearGradient>
            </defs>
            <rect x="1" y="1" width="158" height="98" rx="12" fill={`url(#${id})`} className="stroke-foreground/40" />
            <path className="fill-background" d="M16 14h4v2h4v-2h4v2h2v6h-2v2h-2v2h-2v2h-4v-2h-2v-2h-2v-2h-2v-6h2z" />
            <g className="fill-foreground">
                <circle cx="24" cy="60" r="5" />
                <path d="M14 74q10-13 20 0z" />
                <rect x="44" y="57" width="46" height="5" rx="2.5" />
                <rect x="44" y="67" width="30" height="4" rx="2" opacity=".55" />
            </g>
            <path className="fill-foreground" d="M108 22h8v8h8v-8h8v8h8v16h-8v8h-8v8h-8v-8h-8v-8h-8V30h8z" />
        </svg>
    );
}
