export const stages = [
    "Escrivaninha",
    "Estante de madeira",
    "Sala de leitura",
    "Biblioteca particular",
    "Grande biblioteca",
    "Biblioteca celestial",
  ],
  threshold = [0, 300, 700, 1000, 1500, 2100];
const repeat = (n: number, f: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join("");
export function scene(n: number, lamp: boolean, cat: boolean, stars: boolean) {
  let z = 83;
  const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647,
    color = [
      "#884c3d",
      "#477479",
      "#6d5c74",
      "#aa7540",
      "#3d5569",
      "#a34a35",
      "#646849",
      "#c19263",
    ];
  const stack = (x: number, y: number, w: number, h: number, c: string) =>
    `<g transform="translate(${x} ${y})"><rect y="-${h}" width="${w}" height="${h}" fill="${c}" rx="1.4"/><path stroke="#edc992" opacity=".65" d="M1 ${5 - h}h${w - 2}M1 ${8 - h}h${w - 2}M1 -6h${w - 2}"/><path stroke="#231e28" stroke-width="2" opacity=".5" d="M1 0v-${h}"/></g>`;
  function shelf(x: number, y: number, w: number, rows: number) {
    return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${rows * 46 + 10}" fill="#1f171c" stroke="#754536" stroke-width="7"/>${repeat(
      rows,
      (j) => {
        let pos = 5;
        return (
          repeat(22, () => {
            const b = 6 + Math.floor(rnd() * 8);
            pos += b;
            if (pos > w - 6) return "";
            return stack(
              pos - b,
              44 + 46 * j,
              b - 0.4,
              22 + Math.floor(rnd() * 18),
              color[Math.floor(rnd() * 8)],
            );
          }) +
          `<path d="M0 ${45 + 46 * j}h${w}" stroke="#945c40" stroke-width="4"/><path d="M0 ${48 + 46 * j}h${w}" stroke="#40252b" stroke-width="3"/>`
        );
      },
    )}<path d="M-8 0H${w + 8}M-4 -6H${w + 4}" stroke="#935c3d" stroke-width="6"/></g>`;
  }
  return `<svg role="img" aria-label="${stages[n]} sob a luz da lua" viewBox="0 0 760 340" class="roomArt" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="wall" x2="0" y2="1"><stop stop-color="#101526"/><stop offset="1" stop-color="#423142"/></linearGradient>
<linearGradient id="sky2" x2="0" y2="1"><stop stop-color="${n === 5 ? "#542873" : "#121f4d"}"/><stop offset=".72" stop-color="#5480a7"/><stop offset="1" stop-color="#eda57a"/></linearGradient>
<radialGradient id="warm"><stop stop-color="#ffd076" stop-opacity=".72"/><stop offset="1" stop-color="#ee8a39" stop-opacity="0"/></radialGradient>
<clipPath id="arch"><path d="M256 252V141a124 124 0 0 1 248 0v111Z"/></clipPath></defs>
<rect width="760" height="340" fill="url(#wall)"/>${repeat(20, (i) => `<path stroke="#ba8a5b" opacity=".1" d="M${i * 40} 0v320"/>`)}
<g clip-path="url(#arch)"><rect width="760" height="260" fill="url(#sky2)"/>
${repeat(115, () => `<circle cx="${256 + rnd() * 250}" cy="${rnd() * 190}" r="${rnd() * 1.45}" fill="#fff0c8"/>`)}
<circle cx="416" cy="90" r="58" fill="url(#warm)"/><circle cx="416" cy="90" r="23" fill="#ffedc1"/>
${repeat(3, (j) => `<path d="M230 260 ${repeat(70, (i) => `L${230 + 5 * i} ${165 + j * 24 + Math.sin(i * 0.18 + j * 2) * 24 + rnd() * 9}`)} V260" fill="${["#395076", "#253658", "#111f35"][j]}"/>`)}
${repeat(35, (i) => {
  const h = 15 + rnd() * 48;
  return `<path fill="#101c30" transform="translate(${250 + 8 * i} 251) scale(${h / 60})" d="M0-60l-8 30 5-3-11 33h28L3-33l5 3Z"/>`;
})}
<path stroke="#1b1928" stroke-width="6" d="M380 0v250M250 139h260M250 200h260M317 250V139l-22-89M443 250V139l22-89"/></g>
<path d="M252 251V141a128 128 0 0 1 256 0v110" stroke="#855337" stroke-width="9" fill="none"/>
<path d="M244 251V141a136 136 0 0 1 272 0v110" stroke="#c99158" stroke-width="2" fill="none"/>
${n >= 1 ? shelf(22, n >= 3 ? 24 : 115, 194, n >= 3 ? 6 : 4) : ""}
${n >= 2 ? shelf(544, n >= 3 ? 24 : 115, 194, n >= 3 ? 6 : 4) : ""}
${n >= 4 ? repeat(2, (i) => `<g transform="translate(${i ? 525 : 218} 0)"><path d="M-3 0h10v320H-3Z" fill="#bd9056"/><path d="M-7 12h19M-7 20h19M-7 285h19" stroke="#edc58a" stroke-width="5"/></g>`) : ""}
${n >= 4 ? '<path d="M50 340 142 57M91 340 183 57" stroke="#492d25" stroke-width="10"/>' + repeat(8, (i) => `<path stroke="#bb8150" stroke-width="6" d="M${135 - 10 * i} ${80 + 31 * i}h40"/>`) : ""}
${stars && n >= 3 ? repeat(n === 5 ? 21 : 6, (i) => `<g transform="translate(${i % 2 ? 540 + rnd() * 210 : rnd() * 210} ${12 + rnd() * (n === 5 ? 200 : 72)})"><path stroke="#e7b579" d="M0 0v-310"/><circle r="28" fill="url(#warm)"/><path fill="#fff3be" d="M0-11 3-3 9 0 3 3 0 11-3 3-9 0-3-3Z"/></g>`) : ""}
<path d="M0 310H760V340H0Z" fill="#15121d"/><path d="M243 250H517" stroke="#a06d4b" stroke-width="9"/>
<path d="M162 285H598L648 312H112Z" fill="#a77149"/><path d="M112 312H648v14H112ZM137 326h30v14h-30M593 326h30v14h-30" fill="#482c26"/><path stroke="#efc281" d="M113 313H647"/>
${repeat(4, (i) => `<rect x="${181 + 5 * Math.sin(i * 4)}" y="${289 - i * 10}" width="75" height="10" fill="${color[2 * i]}"/><path stroke="#c9ae83" stroke-width="5" d="M${187 + 5 * Math.sin(i * 4)} ${294 - i * 10}h67"/>`)}
${lamp ? '<circle cx="289" cy="256" r="144" fill="url(#warm)"/><path stroke="#77422b" stroke-width="6" d="M287 296v-72M266 296h42"/><path fill="#ffda87" d="M259 247 273 210h28l14 37Z"/><ellipse cx="287" cy="247" rx="28" ry="5" fill="#fff3c2"/>' : ""}
<path fill="#42272a" d="M318 301h125v7H318Z"/><path fill="#ffe2a8" d="M318 301l13-23q26-5 49 5 18-9 49-5l14 23q-40-4-63 5-24-8-62-5"/><path stroke="#ad774b" d="M380 283v23"/>${repeat(5, (i) => `<path stroke="#b59871" d="M${336 - i * 2} ${281 + i * 3.6}l38 3M386 ${284 + i * 3.6}l${36 + i * 2}-3"/>`)}
${cat && n >= 2 ? '<g fill="#191725"><ellipse cx="523" cy="282" rx="43" ry="19"/><path d="M476 277 473 248 487 256 501 255 512 246 514 275q-17 24-38 2"/><path d="M554 284Q587 288 562 313T577 333" stroke="#191725" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M482 269q5 5 9 0M497 269q5 5 9 0" stroke="#f1c584" fill="none"/></g>' : ""}
</svg>`;
}
