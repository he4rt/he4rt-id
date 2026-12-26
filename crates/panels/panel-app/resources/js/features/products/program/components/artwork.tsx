import { useId } from 'react';
import type { ProductId } from '../types';

function Spark({ x, y, size }: { x: number; y: number; size: number }) {
    return (
        <path
            transform={`translate(${x} ${y}) scale(${size})`}
            fill="var(--accent-foreground)"
            d="M0-20Q2-2 20 0Q2 2 0 20Q-2 2-20 0Q-2-2 0-20"
        />
    );
}

function Stack({ plate }: { plate: string }) {
    return (
        <>
            {[108, 54, 0].map((offset) => (
                <g key={offset} transform={`translate(0 ${offset})`} strokeLinejoin="round">
                    <path
                        d="M62 115 216 35 369 115v27l-153 80L62 142Z"
                        fill="var(--art-deep)"
                        stroke="var(--art-deep)"
                        strokeWidth="5"
                    />
                    <path d="M62 115 216 195v27L62 142Z" fill="var(--art-edge)" />
                    <path
                        d="M62 115 216 35 369 115 216 195Z"
                        fill={plate}
                        stroke="var(--accent-foreground)"
                        strokeWidth="2"
                    />
                    {[0, 1, 2].map((dot) => (
                        <circle key={dot} r="3" cx={82 + dot * 12} cy={140 + dot * 6} fill="var(--accent-foreground)" />
                    ))}
                    {offset === 0 && (
                        <path
                            d="M180 98 150 115 180 132M250 98 280 115 250 132M232 87 199 145"
                            stroke="var(--accent-foreground)"
                            strokeWidth="11"
                            strokeLinecap="round"
                            fill="none"
                        />
                    )}
                </g>
            ))}
            <Spark x={74} y={59} size={1.1} />
            <Spark x={371} y={260} size={0.7} />
            <Spark x={324} y={47} size={0.45} />
        </>
    );
}

const bars = Array.from({ length: 24 }, (_, index) => {
    const height = 18 + 130 * Math.abs(Math.sin(index / 4.8)) + 50 * Math.sin(index * 0.83);
    // Rounded so the server and the browser render the same attributes.
    return { x: 23 + index * 16, y: (160 - height / 2).toFixed(2), height: height.toFixed(2) };
});

function Sound({ plate }: { plate: string }) {
    return (
        <>
            <g transform="rotate(-14 215 173)">
                <circle cx="215" cy="160" r="133" fill="var(--art-deep)" />
                {[0, 10, 20, 30, 40, 50].map((inset) => (
                    <ellipse
                        key={inset}
                        cx="215"
                        cy="160"
                        rx={201 - inset}
                        ry={135 - inset}
                        stroke="var(--accent-foreground)"
                        strokeOpacity=".32"
                        fill="none"
                    />
                ))}
                {bars.map(({ x, y, height }) => (
                    <rect
                        key={x}
                        x={x}
                        y={y}
                        width="10"
                        height={height}
                        rx="5"
                        fill={plate}
                        stroke="var(--accent-foreground)"
                    />
                ))}
            </g>
            <Spark x={363} y={74} size={0.9} />
            <Spark x={77} y={112} size={0.65} />
            <Spark x={285} y={298} size={0.6} />
        </>
    );
}

export function Artwork({ product, className }: { product: ProductId; className: string }) {
    const id = useId();
    const plate = `url(#${id})`;
    return (
        <svg aria-hidden="true" viewBox="0 0 430 360" className={'program-art ' + className}>
            <defs>
                <linearGradient id={id} x2=".8" y2="1">
                    <stop stopColor="var(--art-edge)" />
                    <stop offset="1" stopColor="var(--art-highlight)" />
                </linearGradient>
            </defs>
            {product === 'academy' ? <Stack plate={plate} /> : <Sound plate={plate} />}
        </svg>
    );
}
