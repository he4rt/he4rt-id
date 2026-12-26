export function HeartMark({ className }: { className: string }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 32 28" className={'shrink-0 fill-accent ' + className}>
            <path d="M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z" />
        </svg>
    );
}
