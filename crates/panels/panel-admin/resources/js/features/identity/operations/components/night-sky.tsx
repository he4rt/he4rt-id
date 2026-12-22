import { useId } from 'react';

export function NightSky() {
    const id = useId();
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 128 80"
            shapeRendering="crispEdges"
            className="hidden w-full fill-current text-accent [@media(min-height:44rem)]:block"
        >
            <defs>
                <linearGradient id={id + 'dusk'} x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity="0" />
                    <stop offset="1" stopColor="currentColor" stopOpacity=".28" />
                </linearGradient>
                <path
                    id={id + 'fir'}
                    d="M0 0h1v3h1v3h1v2H2v2h2v2H2v1h2v2h1v2H1v3H0v-3h-4v-2h1v-2h2v-1h-2v-2h2V8h-1V6h1V3h1Z"
                />
                <path id={id + 'spark'} d="M0 0h1v2h2v1H1v2H0V3h-2V2h2Z" />
            </defs>
            <path fill={'url(#' + id + 'dusk)'} d="M0 0h128v80H0z" />
            <path
                opacity=".6"
                d="M4 28h1v1H4zM35 10h1v1h-1zM46 34h1v1h-1zM65 17h1v1h-1zM29 24h1v1h-1zM91 40h1v1h-1zM113 12h1v1h-1zM78 6h1v1h-1zM119 34h1v1h-1zM60 39h1v1h-1z"
            />
            <use href={'#' + id + 'spark'} x="17" y="17" />
            <use href={'#' + id + 'spark'} x="54" y="24" opacity=".6" />
            <use href={'#' + id + 'spark'} x="108" y="31" />
            <path d="M89 15h6v1h-3v2h-2v2h-1v6h1v2h2v1h2v1h5v-1h2v-2h1v3h-2v2h-2v1h-2v1h-8v-1h-2v-2h-2v-2h-1v-2h-1v-6h1v-2h2v-2h2v-1h2Z" />
            <path
                opacity=".24"
                d="M0 47h6v-3h4v-3h4v-3h3v-2h4v3h4v3h3v2h7v3h5v3h10v3h13v-3h5v-3h5v-2h4v-2h3v3h6v3h8v3h5v2h8v-4h7v-4h5v-3h5v-3h4v40H0Z"
            />
            <path
                opacity=".35"
                d="M0 55h9v2h13v-3h6v-3h6v-2h8v4h4v2h5v4h8v2h13v-2h7v-3h6v-2h9v-3h8v-3h4v-2h5v3h4v2h5v2h8v27H0Z"
            />
            <g className="text-surface">
                <path d="M0 59h10v2h10v3h12v2h8v3h9v2h16v2h14v-3h9v-2h8v-3h9v-3h7v-3h9v-3h7v24H0Z" />
                <use href={'#' + id + 'fir'} transform="translate(4 34) scale(1.6)" />
                <use href={'#' + id + 'fir'} x="14" y="44" />
                <use href={'#' + id + 'fir'} transform="translate(24 52) scale(.75)" />
                <use href={'#' + id + 'fir'} transform="translate(34 56) scale(.65)" />
                <use href={'#' + id + 'fir'} transform="translate(87 61) scale(.55)" />
                <use href={'#' + id + 'fir'} transform="translate(98 51) scale(.85)" />
                <use href={'#' + id + 'fir'} transform="translate(109 40) scale(1.3)" />
                <use href={'#' + id + 'fir'} x="117" y="43" />
                <use href={'#' + id + 'fir'} transform="translate(126 29) scale(1.7)" />
            </g>
        </svg>
    );
}
