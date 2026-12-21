// A mesma ilustração vetorial aparece na central e nas páginas de autenticação.
const repeat = (count, render) => Array.from({ length: count }, (_, i) => render(i)).join('');
const heart = 'M4 0h8v4h8V0h8v4h4v12h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0V4h4Z';
const waves = repeat(
    54,
    (i) => `<path d="M-40 ${165 + i * 3} C175 ${350 - i * 3.3} 255 ${75 + i * 7.5} 510 ${-84 + i * 5}"/>`,
);
const orbit = repeat(
    3,
    (i) => `<ellipse cx="330" cy="249" rx="${312 - i * 15}" ry="${172 - i * 16}" opacity="${0.36 - i * 0.09}"/>`,
);
const bars = repeat(35, (i) => `<path stroke-width="${i % 5 ? 1.6 : 4}" d="M${39 + i * 4} 218v24"/>`);
export const pass = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 500">
<defs>
  <linearGradient id="card" x2=".95" y2=".8"><stop stop-color="#d5bfff"/><stop offset=".22" stop-color="#9966fa"/><stop offset=".58" stop-color="#6532d9"/><stop offset="1" stop-color="#2a156c"/></linearGradient>
  <linearGradient id="glass" x1=".2" x2=".6" y2="1"><stop stop-color="#fbf8ff"/><stop offset=".28" stop-color="#ebbbff"/><stop offset=".5" stop-color="#a19bff"/><stop offset=".72" stop-color="#98e2ff"/><stop offset="1" stop-color="#eeebff"/></linearGradient>
  <linearGradient id="rim" x2=".85" y2="1"><stop stop-color="#fff"/><stop offset=".52" stop-color="#d3b5ff"/><stop offset=".7" stop-color="#8968ff"/><stop offset="1" stop-color="#edbaff"/></linearGradient>
  <linearGradient id="edge"><stop stop-color="#7a55cc"/><stop offset=".07" stop-color="#271169"/><stop offset=".84" stop-color="#473099"/><stop offset=".97" stop-color="#aa8dff"/><stop offset="1" stop-color="#5234c9"/></linearGradient>
  <radialGradient id="aura"><stop stop-color="#834cff" stop-opacity=".54"/><stop offset="1" stop-color="#7840ef" stop-opacity="0"/></radialGradient>
  <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="white" opacity=".34"/></pattern>
  <clipPath id="face"><rect width="438" height="275" rx="30"/></clipPath>
  <path id="pixel" d="${heart}"/>
  <path id="star" d="M0-16Q1-1 16 0Q1 1 0 16Q-1 1-16 0Q-1-1 0-16" fill="#ecdefe"/>
</defs>
<ellipse cx="330" cy="252" rx="330" ry="248" fill="url(#aura)"/>
<g fill="none" transform="rotate(-23 330 249)" stroke="#b896ff">${orbit}</g>
<g transform="translate(330 248) rotate(-12) skewX(5) translate(-219 -137)">
  <rect y="8" width="438" height="275" rx="30" fill="url(#edge)" stroke="#bda7ff" stroke-opacity=".38"/>
  <g clip-path="url(#face)">
    <rect width="438" height="275" fill="url(#card)"/>
    <rect width="438" height="275" fill="url(#dots)" opacity=".44"/>
    <path d="M0 0H352L99 275H0Z" fill="white" opacity=".055"/>
    <g stroke="url(#glass)" stroke-width="1" fill="none" opacity=".48">${waves}</g>
    <path d="M0 0h438v275H0Z" fill="none" stroke="url(#rim)" stroke-width="4"/>
  </g>
  <rect width="438" height="275" rx="30" fill="none" stroke="url(#rim)" stroke-width="2"/>
  <g fill="#241053">
    <use href="#pixel" transform="translate(35 31) scale(.96)"/>
    <text x="77" y="55" font-family="Arial,sans-serif" font-size="27" font-weight="bold" letter-spacing="-1.4">He4rt ID</text>
  </g>
  <g stroke="#e9dbff" fill="none" stroke-width="3" stroke-linecap="round">
    <path d="M385 37q7 8 0 16m7-20q10 12 0 24m7-28q13 16 0 32"/>
  </g>
  <g transform="translate(277 82) scale(3.75)">
    <use href="#pixel" y="1.6" fill="#2d1484"/>
    <use href="#pixel" y=".8" fill="#814fc7"/>
    <use href="#pixel" fill="url(#glass)" stroke="#f7ebff" stroke-width=".3"/>
    <path fill="#fff" opacity=".45" d="M4 0h8v4H8v4H4Z"/>
  </g>
  <g fill="#e5dcff">
    <circle cx="56" cy="142" r="21" opacity=".18"/>
    <circle cx="56" cy="136" r="7"/><path d="M43 153q13-18 26 0q-13 11-26 0"/>
    <rect x="91" y="132" width="105" height="6" rx="3"/><rect x="91" y="147" width="71" height="5" rx="3" opacity=".55"/>
  </g>
  <g stroke="#efe4ff" opacity=".88">${bars}</g>
  <text x="220" y="240" font-family="monospace" font-size="12" fill="#ede6ff" letter-spacing="3">HE4RT ID</text>
</g>
<g transform="translate(505 359) rotate(12)">
  <rect x="-44" y="-41" width="88" height="88" rx="26" fill="#23134b" stroke="#7652bc"/>
  <rect x="-44" y="-45" width="88" height="88" rx="26" fill="url(#glass)" stroke="white" stroke-width="1.5"/>
  <path d="M0-25Q11-17 22-16V-1Q22 16 0 26Q-22 16-22-1V-16Q-11-17 0-25" fill="#43208e"/>
  <path d="M-10 0l7 7L11-7" stroke="white" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
</g>
<use href="#star" transform="translate(116 114) scale(1.2)"/><use href="#star" transform="translate(148 96) scale(.5)"/>
<use href="#star" transform="translate(604 258) scale(.84)"/><use href="#star" transform="translate(229 440) scale(.6)"/>
</svg>`;
