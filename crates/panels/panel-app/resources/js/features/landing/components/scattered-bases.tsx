import './scattered-bases.css';

const apps = [
    { name: 'first', y: 12 },
    { name: 'second', y: 96 },
    { name: 'third', y: 180 },
];

/** Each app keeps its own copy of the same person until the ID holds one. */
export function ScatteredBases({ className }: { className?: string }) {
    return (
        <svg aria-hidden="true" className={'scattered-bases ' + className} viewBox="0 0 440 248" fill="none">
            {apps.map(({ name, y }) => (
                <g key={name}>
                    <path
                        className="scattered-line stroke-accent"
                        pathLength="1"
                        strokeWidth="1.5"
                        d={`M124 ${y + 28}C220 ${y + 28} 220 124 304 124`}
                    />
                    <rect
                        x="4"
                        y={y}
                        width="120"
                        height="56"
                        rx="10"
                        className="fill-surface stroke-border"
                        strokeWidth="1.5"
                    />
                    <g className="fill-muted">
                        <circle cx="30" cy={y + 22} r="6" />
                        <path d={`M18 ${y + 41}q12-15 24 0z`} />
                        <rect x="54" y={y + 19} width="52" height="5" rx="2.5" />
                        <rect x="54" y={y + 32} width="34" height="5" rx="2.5" opacity=".55" />
                    </g>
                </g>
            ))}
            <g className="scattered-heart">
                <circle cx="362" cy="124" r="58" className="fill-accent/10 stroke-accent/40" strokeWidth="1.5" />
                <path
                    className="fill-accent"
                    transform="translate(330 96) scale(2)"
                    d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z"
                />
            </g>
        </svg>
    );
}
