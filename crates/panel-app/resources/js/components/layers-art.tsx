import { useId } from 'react';

export function LayersArt({ className }: { className?: string }) {
    const id = useId();
    return (
        <svg aria-hidden="true" className={className} viewBox="0 0 480 480" fill="none">
            <defs>
                <pattern id={id + 'grid'} width="56" height="32" patternUnits="userSpaceOnUse">
                    <path d="M0 0 56 32M56 0 0 32" stroke="currentColor" strokeWidth=".6" opacity=".24" />
                </pattern>
                <linearGradient id={id + 'surface'} x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="var(--surface)" />
                    <stop offset="1" stopColor="var(--accent-soft)" />
                </linearGradient>
                <linearGradient id={id + 'top'} x1="0" y1="0" x2=".7" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".5" />
                    <stop offset="1" stopColor="currentColor" />
                </linearGradient>
                <path
                    id={id + 'tile'}
                    d="M227 146q13-7 26 0l139 79q17 10 0 20l-139 79q-13 7-26 0L88 245q-17-10 0-20z"
                />
            </defs>
            <rect width="480" height="480" fill={'url(#' + id + 'grid)'} />
            <path
                d="M80 123v245M400 123v245M240 36v408M32 268l416-237M448 268 32 31"
                stroke="currentColor"
                strokeDasharray="3 5"
                opacity=".5"
            />
            {[84, 0, -84].map((y) => (
                <g key={y} transform={'translate(0 ' + y + ')'} stroke="currentColor">
                    <use href={'#' + id + 'tile'} y="10" fill="var(--accent-soft)" />
                    <use href={'#' + id + 'tile'} fill={'url(#' + id + 'surface)'} />
                    {y < 0 && <use href={'#' + id + 'tile'} fill={'url(#' + id + 'top)'} />}
                </g>
            ))}
            <g
                transform="translate(240 152) scale(3 1.7) translate(-12 -12)"
                stroke="var(--accent-foreground)"
                strokeWidth="1.8"
                strokeLinejoin="round"
                strokeLinecap="round"
            >
                <path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5" />
            </g>
        </svg>
    );
}
