const range = (n) => Array.from({ length: n }, (_, i) => i);
const spark = (x, y, size) =>
    `<path transform="translate(${x} ${y}) scale(${size})" fill="var(--paper)" d="M0-20Q2-2 20 0Q2 2 0 20Q-2 2-20 0Q-2-2 0-20"/>`;

function stack() {
    const slabs = [108, 54, 0]
        .map(
            (offset, i) => `<g transform="translate(0 ${offset})" stroke-linejoin="round">
    <path d="M62 115 216 35 369 115v27l-153 80L62 142Z" fill="var(--deep)" stroke="var(--deep)" stroke-width="5"/>
    <path d="M62 115 216 195v27L62 142Z" fill="var(--edge)"/>
    <path d="M62 115 216 35 369 115 216 195Z" fill="url(#plate)" stroke="var(--paper)" stroke-width="2"/>
    ${range(3)
        .map((n) => `<circle r="3" cx="${82 + n * 12}" cy="${140 + n * 6}" fill="var(--paper)"/>`)
        .join('')}
    ${
        i === 2
            ? `<g stroke="var(--paper)" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" fill="none">
      <path d="M180 98 150 115 180 132 M250 98 280 115 250 132 M232 87 199 145"/>
    </g>`
            : ''
    }
  </g>`,
        )
        .join('');
    return slabs + spark(74, 59, 1.1) + spark(371, 260, 0.7) + spark(324, 47, 0.45);
}

function sound() {
    const bars = range(24)
        .map((i) => {
            const h = 18 + 130 * Math.abs(Math.sin(i / 4.8)) + 50 * Math.sin(i * 0.83);
            return `<rect x="${23 + i * 16}" y="${160 - h / 2}" width="10" height="${h}" fill="url(#plate)" stroke="var(--paper)" rx="5"/>`;
        })
        .join('');
    return (
        `<g transform="rotate(-14 215 173)">
    <circle cx="215" cy="160" r="133" fill="var(--deep)"/>
    ${range(6)
        .map(
            (i) =>
                `<ellipse cx="215" cy="160" rx="${201 - i * 10}" ry="${135 - i * 10}" stroke="var(--paper)" stroke-opacity=".32" fill="none"/>`,
        )
        .join('')}
    ${bars}
  </g>` +
        spark(363, 74, 0.9) +
        spark(77, 112, 0.65) +
        spark(285, 298, 0.6)
    );
}

export function artwork(academy) {
    return `<svg class="art" viewBox="0 0 430 360" aria-hidden="true">
    <defs><linearGradient id="plate" x2=".8" y2="1">
      <stop stop-color="var(--edge)"/><stop offset="1" stop-color="var(--highlight)"/>
    </linearGradient></defs>
    ${academy ? stack() : sound()}
  </svg>`;
}
