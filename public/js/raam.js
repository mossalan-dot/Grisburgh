// ════════════════════════════════════════════════════════════════════════════
//  HET GLAS: het raam van een Paladin
// ════════════════════════════════════════════════════════════════════════════
// Een spitsboog van 100 breed en 150 hoog, met x = 0 in het midden en y = 0 in de
// punt. Van buiten naar binnen: een rand van twintig ruiten (een per Paladin-level),
// een veld van gekleurd glas, en in het midden de figuur van je eed.
//
// De figuur is een ledenpop. Een houding is een handvol hoeken, en `houding(t)` van
// een eed zegt hoe hij van rust naar zijn grote gebaar gaat. Daardoor kan glas bewegen.
//
// Een nieuwe eed is een regel in EDEN: kleuren, een veld, een hoofd en wat hij vasthoudt.

export const BREED = 100, HOOG = 150, AANZET = 66;
const STRAAL = (2500 + AANZET * AANZET) / 100, TAU = Math.PI * 2, RAD = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;
/** Vast toeval: dezelfde ruit heeft altijd dezelfde tint. */
export const ruis = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** De helft van de spitsboog, van linksonder tot de punt, `d` naar binnen toe. */
export function boog(d = 0, stap = 24) {
  const r = STRAAL - d, mx = STRAAL - 50, uit = [[-(50 - d), HOOG - Math.min(d, 1.2)]], top = Math.acos(Math.min(1, mx / r));
  for (let i = 0; i <= stap; i++) { const h = top * i / stap; uit.push([mx - r * Math.cos(h), AANZET - r * Math.sin(h)]); }
  return uit;
}
export const omtrek = (d) => { const l = boog(d); return [...l, ...l.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
/** Een punt op een lijn, op deel `u` van zijn lengte. */
function langs(l, u) {
  const af = [0]; for (let i = 1; i < l.length; i++) af.push(af[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  const w = u * af[af.length - 1]; let i = 1; while (i < l.length - 1 && af[i] < w) i++;
  const f = (w - af[i - 1]) / (af[i] - af[i - 1] || 1); return [mix(l[i - 1][0], l[i][0], f), mix(l[i - 1][1], l[i][1], f)];
}
/** Twintig randruiten. Ze vullen zich van onderen, om en om links en rechts, tot in de punt. */
export function rand() {
  const buiten = boog(1.2), binnen = boog(7.2), uit = [];
  for (let i = 0; i < 10; i++) for (const s of [1, -1]) {
    const p = []; for (let k = 0; k <= 4; k++) p.push(langs(buiten, (i + k / 4) / 10)); for (let k = 4; k >= 0; k--) p.push(langs(binnen, (i + k / 4) / 10));
    uit.push(p.map(([x, y]) => [x * s, y]));
  }
  return uit;
}

// ── Het veld achter de figuur ────────────────────────────────────────────────
const VELD = {
  // Stralen vanuit het hoofd.
  stralen() {
    const uit = [], n = 22, ring = [0, 17, 31, 47, 66, 110];
    for (let r = 0; r < 5; r++) for (let i = 0; i < n; i++) { const a = (i + (r % 2) * .0) / n * TAU, b = (i + 1) / n * TAU, p = (h, q) => [Math.sin(h) * q, 48 - Math.cos(h) * q]; uit.push([[p(a, ring[r]), p(a, ring[r + 1]), p(b, ring[r + 1]), p(b, ring[r])], (i + r) % 2 ? r : r + 1]); }
    return uit;
  },
  // Ruitjes, zoals in elke dorpskerk.
  ruit() { const uit = []; for (let j = -1; j < 14; j++) for (let i = -5; i <= 5; i++) { const x = i * 10 + (j % 2 ? 5 : 0), y = j * 8.6 + 4; uit.push([[[x, y - 8.6], [x + 5, y], [x, y + 8.6], [x - 5, y]], Math.abs(i) + (j % 3)]); } return uit; },
  // Schubben of bladeren, elk over de vorige.
  schub() {
    const uit = []; for (let j = 0; j < 15; j++) for (let i = -5; i <= 5; i++) { const x = i * 11 + (j % 2 ? 5.5 : 0), y = j * 8.2 - 2, p = [[x - 5.5, y]]; for (let k = 0; k <= 8; k++) { const h = Math.PI * k / 8; p.push([x - Math.cos(h) * 5.5, y + 5 + Math.sin(h) * 7.5]); } p.push([x + 5.5, y]); uit.push([p, (i * i + j) % 5]); }
    return uit.reverse();
  },
  // Gestapelde stenen: streng en recht.
  steen() { const uit = []; for (let j = 0; j < 15; j++) for (let i = -4; i <= 4; i++) { const x = i * 13 + (j % 2 ? 6.5 : 0), y = j * 8.4; uit.push([[[x - 6.5, y], [x + 6.5, y], [x + 6.5, y + 8.4], [x - 6.5, y + 8.4]], Math.abs(i) + j % 2]); } return uit; },
};

// ── Wat hij vasthoudt ────────────────────────────────────────────────────────
// Getekend vanuit de hand (0,0), met de punt omhoog. Elk deel: [vorm, kleur].
const STAAL = '#cfe0ee', STAAL2 = '#9db6cc', GOUD = '#f6c23c', HOUT = '#8a5626', LEER = '#6d3a1c';
const rond = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const DING = {
  zwaard: [['M-1.7-4-1.5-33 0-38V-4Z', STAAL], ['M1.7-4 1.5-33 0-38V-4Z', STAAL2], ['M-6.5-5.2 6.5-5.2 5.6-2.8-5.6-2.8Z', GOUD], ['M-1-2.8H1V4H-1Z', LEER], [rond(0, 5.4, 1.9), GOUD]],
  gebroken: [['M-1.8-4-1.6-19 .4-15.5 0-4Z', STAAL], ['M1.8-4 1.5-20.5.4-15.5 0-4Z', STAAL2], ['M-6.5-5.2 6.5-5.2 5.6-2.8-5.6-2.8Z', '#7d7488'], ['M-1-2.8H1V4H-1Z', '#2b2233'], [rond(0, 5.4, 1.9), '#7d7488'], ['M-3-25-.4-32 1.5-27Z', STAAL2]],
  krom: [['M-1.5-4C-1-16 2-25 10-33 7-20 5-12 1.6-4Z', STAAL], ['M-5-5 5.5-5 4.6-2.8-4.6-2.8Z', GOUD], ['M-1-2.8H1.2L2 4.4H-.4Z', LEER], [rond(1, 5.6, 1.7), GOUD]],
  speer: [['M-.8 36-.8-30H.8L.8 36Z', HOUT], ['M0-44 3-34 0-29V-44Z', STAAL2], ['M0-44-3-34 0-29Z', STAAL], [rond(0, -28.5, 1.5), GOUD]],
  hamer: [['M-1-10H1V11H-1Z', HOUT], ['M-8-18.5 8-18.5 8.8-10-8.8-10Z', STAAL], ['M-3-19.6H3V-9H-3Z', GOUD], [rond(0, 11.6, 1.6), GOUD]],
  bijl: [['M-1-26H1V11H-1Z', HOUT], ['M1-24C7-27 11-25 13-20 11-14 7-12 1-14Z', STAAL], ['M-1-22-6-19-1-16Z', STAAL2], [rond(0, 11.6, 1.5), GOUD]],
  mace: [['M-1-14H1V11H-1Z', HOUT], [rond(0, -18, 4.6), STAAL], ['M-7-18-3-21-3-15ZM7-18 3-21 3-15ZM0-26-2.5-22 2.5-22Z', STAAL2], ['M-2.2-13.4H2.2V-11.4H-2.2Z', GOUD], [rond(0, 11.6, 1.6), GOUD]],
  toorts: [['M-1.7-5H1.7L.9 13H-.9Z', HOUT], ['M-3.4-8H3.4L2.4-4H-2.4Z', GOUD], ['M0-24C6-16 5-11 2.6-8H-2.6C-5-11-4-15 0-24Z', '#ff8a1f'], ['M0-17C2.4-13 2-10 1.2-8H-1.2C-2-10-1.8-13 0-17Z', '#ffe884']],
  staf: [['M-1 38C-1.6 14-.2-6-1.4-26L1.2-25C1.6-6.2 14 1 38Z', HOUT], ['M0-26C-7-28-8-36-2-39 5-40 7-32 2-30 4-34 1-37-2-35-5-33-3-28 0-26Z', '#a8742e'], ['M-1-14C-7-15-9-20-8-23-4-22-1-19-1-14ZM1-5C7-6 9-11 8-14 4-13 1-10 1-5ZM-1 6C-7 5-9 0-8-3-4-2-1 1-1 6Z', '#6fcf4a']],
  vlag: [['M-.8 36-.8-42H.8L.8 36Z', HOUT], ['M1-40C10-43 15-36 25-39L21-31 25-23C15-20 10-27 1-24Z', '#c3202c'], ['M8-37 14-33 8-28 10.5-33Z', '#1c1a22'], [rond(0, -43, 1.6), GOUD]],
  scepter: [['M-.9-16H.9V13H-.9Z', GOUD], [rond(0, -19, 3.4), '#e2343e'], ['M-1-26H1V-24H3V-22.4H-3V-24H-1Z', GOUD]],
  duif: [['M-9-9C-4-12 0-9 1-6 3-10 9-12 12-10 8-7 6-3 1-2-3-1-6-3-9-9Z', '#f4f8ff'], ['M1-6C3-10 9-12 12-10L4-4Z', '#cfdff2'], ['M-9-9-11.6-8.4-8.6-7.4Z', GOUD]],
};
const SCHILD = {
  zon: [[rond(0, 0, 8.4), GOUD], [rond(0, 0, 6.4), '#d8442c'], ['M0-5 1.4-1.4 5 0 1.4 1.4 0 5-1.4 1.4-5 0-1.4-1.4Z', '#ffe884']],
  oog: [['M-8-10H8V0C8 7 3 10 0 12-3 10-8 7-8 0Z', '#dfe6f4'], ['M-6.4-8.4H6.4V0C6.4 6 2.6 8.4 0 10-2.6 8.4-6.4 6-6.4 0Z', '#39439c'], ['M-5.4-1C-3-4.6 3-4.6 5.4-1 3 2.6-3 2.6-5.4-1Z', '#f4f8ff'], [rond(0, -1, 1.9), '#f0b429']],
  kroon: [['M-8-10H8V0C8 7 3 10 0 12-3 10-8 7-8 0Z', GOUD], ['M-6.4-8.4H6.4V0C6.4 6 2.6 8.4 0 10-2.6 8.4-6.4 6-6.4 0Z', '#5b2a9a'], ['M-4.6 2-5-4-2.4-1.4 0-5 2.4-1.4 5-4 4.6 2Z', '#ffdf70']],
};

// ── De eden ──────────────────────────────────────────────────────────────────
// `houding(t)`: per arm [schouder, elleboog] in graden (0 hangt, 90 opzij, 180 omhoog)
// en de stand van wat hij vasthoudt. t gaat van 0 (rust) naar 1 (het grote gebaar).
const G = (a, b) => (t) => mix(a, b, t);
export const EDEN = {
  devotion: { naam: 'Oath of Devotion', match: /devotion/i, veld: 'stralen', glas: ['#fff3bf', '#ffd65a', '#5ea6ea', '#ffc23a', '#2f6cc6', '#1d4796'], rand: ['#c8232d', '#2a5fc0'], mantel: '#2b5cbb', kleed: '#f6f2e4', harnas: '#cddcea', teken: GOUD, licht: '#ffe39a', hoofd: 'open', halo: '#ffe27a',
    r: { ding: 'zwaard', s: G(38, 158), e: G(78, 14), h: G(8, -4) }, l: { s: G(22, 60), e: G(-96, -40) } },
  ancients: { naam: 'Oath of the Ancients', match: /ancients/i, veld: 'schub', glas: ['#2c8a3a', '#8bcf4a', '#1d6a45', '#4fae4a', '#d9c447'], rand: ['#c47a1c', '#1f6b38'], mantel: '#1d5a30', kleed: '#7fbf4d', harnas: '#d6c489', teken: '#ffe27a', licht: '#d4ffa0', hoofd: 'gewei', halo: '#ffd45c',
    r: { ding: 'staf', s: G(34, 66), e: G(40, 34), h: G(0, 6) }, l: { s: G(16, 122), e: G(-88, 24) } },
  vengeance: { naam: 'Oath of Vengeance', match: /vengeance/i, veld: 'steen', glas: ['#5a4a9a', '#7f6bc4', '#3a3f86', '#a08ad6', '#2b2c62'], rand: ['#a3182a', '#5d5a7c'], mantel: '#a3182a', kleed: '#3a3c58', harnas: '#8f9cb8', teken: '#e2343e', licht: '#ffb0a0', hoofd: 'dicht', halo: '#e8515a',
    r: { ding: 'zwaard', s: G(24, 150), e: G(-94, 30), h: G(180, 24) }, l: { s: G(24, 84), e: G(-94, 6) } },
  glory: { naam: 'Oath of Glory', match: /glory/i, veld: 'stralen', glas: ['#fff0b0', '#ff9d3c', '#ffd256', '#f0602f', '#ffb347', '#c23a3a'], rand: ['#e08a1e', '#b0263a'], mantel: '#c8313a', kleed: '#fff1d2', harnas: '#ecb23a', teken: '#e2562a', licht: '#ffcf80', hoofd: 'lauwer', halo: '#ffd23f',
    r: { ding: 'toorts', s: G(58, 166), e: G(66, 6), h: G(6, 0) }, l: { schild: 'zon', s: G(28, 78), e: G(-64, -20) } },
  oathbreaker: { naam: 'Oathbreaker', match: /oathbreaker/i, veld: 'ruit', glas: ['#4d4460', '#6d5f88', '#33404a', '#7f9a74', '#2a2438'], rand: ['#4a2a5e', '#58606c'], mantel: '#2c1f3c', kleed: '#4b4458', harnas: '#77738a', teken: '#a6e06a', licht: '#c0f09a', hoofd: 'holkroon', halo: '#7a6a96',
    r: { ding: 'gebroken', s: G(20, 112), e: G(16, 58), h: G(152, 10) }, l: { s: G(18, 74), e: G(-70, 58) } },
  conquest: { naam: 'Oath of Conquest', match: /conquest/i, veld: 'steen', glas: ['#8a2430', '#b8433c', '#5c1a2c', '#d6803a', '#3a1626'], rand: ['#2c2a34', '#b8862c'], mantel: '#2a1a26', kleed: '#8a1c28', harnas: '#7f8696', teken: GOUD, licht: '#ffb27a', hoofd: 'hoorns', halo: '#d6803a',
    r: { ding: 'vlag', s: G(44, 78), e: G(34, 58), h: G(0, 0) }, l: { s: G(30, 92), e: G(-92, 62) } },
  redemption: { naam: 'Oath of Redemption', match: /redemption/i, veld: 'schub', glas: ['#a8d8f4', '#dff0fb', '#7fbbe6', '#f6dfe6', '#c5e4f2'], rand: ['#5a9ed0', '#e8b8c4'], mantel: '#6aa6d8', kleed: '#fbf7ee', harnas: '#e8dcc4', teken: '#e8a0b0', licht: '#eaf7ff', hoofd: 'kap', halo: '#ffe9a8',
    r: { ding: 'duif', s: G(40, 118), e: G(62, 38), h: G(0, 0) }, l: { s: G(40, 118), e: G(48, 24) } },
  watchers: { naam: 'Oath of the Watchers', match: /watchers/i, veld: 'ruit', glas: ['#2b3488', '#3f54b8', '#1c2260', '#6d86de', '#c8d4f4'], rand: ['#c8d4f0', '#2b3488'], mantel: '#1c2460', kleed: '#c6d0ea', harnas: '#a9b8d8', teken: '#f0b429', licht: '#cfe0ff', hoofd: 'kam', halo: '#cfd8ff',
    r: { ding: 'speer', s: G(34, 62), e: G(42, 52), h: G(0, -4) }, l: { schild: 'oog', s: G(20, 70), e: G(-58, -14) } },
  crown: { naam: 'Oath of the Crown', match: /crown/i, veld: 'ruit', glas: ['#6a3aa8', '#8f5ccc', '#4c2484', '#e0b040', '#3a1a66'], rand: ['#e0a82c', '#5b2a9a'], mantel: '#5b2a9a', kleed: '#f4e6c0', harnas: '#e4bc50', teken: '#5b2a9a', licht: '#ffe09a', hoofd: 'kroon', halo: '#ffe27a',
    r: { ding: 'scepter', s: G(36, 150), e: G(62, 20), h: G(10, 0) }, l: { schild: 'kroon', s: G(20, 72), e: G(-56, -16) } },
  genies: { naam: 'Oath of the Noble Genies', match: /genie/i, veld: 'schub', glas: ['#17988f', '#46c8b4', '#0f6a78', '#f08a4c', '#f4c95a'], rand: ['#e4663a', '#12808a'], mantel: '#e4663a', kleed: '#1ba79c', harnas: '#f0c65a', teken: '#fff0c8', licht: '#a8fff0', hoofd: 'tulband', halo: '#7ae8d8',
    r: { ding: 'krom', s: G(46, 142), e: G(66, 26), h: G(0, 8) }, l: { s: G(30, 104), e: G(-82, 50) } },
  // Nog geen eed (level 1 en 2), of een eed die we niet kennen: helder glas.
  geen: { naam: 'Helder glas', match: /^$/, veld: 'ruit', glas: ['#c8d8d4', '#dfe8dc', '#b4c8c8', '#e8e4cc', '#a8bcc0'], rand: ['#8fb0b4', '#d4c898'], mantel: '#8aa4b4', kleed: '#eee8d8', harnas: '#c4ccd0', teken: '#b89a50', licht: '#f2f0dc', hoofd: 'open', halo: '#ece0b0',
    r: { ding: 'zwaard', s: G(24, 128), e: G(-94, 24), h: G(180, 6) }, l: { s: G(24, 70), e: G(-94, -20) } },
};
export const eedVan = (sub) => Object.keys(EDEN).find(k => k !== 'geen' && EDEN[k].match.test(sub || '')) || 'geen';

// ── De figuur ────────────────────────────────────────────────────────────────
const HUID = '#f0c9a0';
const HOOFD = {
  open:     [['M-5 48C-5 41 5 41 5 48L5 55 3.4 51-3.4 51-5 55Z', 'h'], ['M-.8 40.5H.8V47H-.8Z', 't']],
  dicht:    [['M-5.2 48C-5.2 40 5.2 40 5.2 48L4.4 57 0 60-4.4 57Z', 'h'], ['M-4.4 49.4-.7 50.4V52L-4.2 51.2ZM4.4 49.4.7 50.4V52L4.2 51.2Z', '#14121c'], ['M-.7 41H.7V59H-.7Z', 't']],
  gewei:    [['M-5 48C-5 41.5 5 41.5 5 48L3.6 46.6-3.6 46.6Z', 'm'], ['M-3 42.6C-9 40-12 34-11 28-8.6 31-8 33-7 35-7 31-6 28-4.4 26-5 32-3 37-1 41.6ZM3 42.6C9 40 12 34 11 28 8.6 31 8 33 7 35 7 31 6 28 4.4 26 5 32 3 37 1 41.6Z', '#e8d29a'], ['M-3.4 54C-3 60 0 63.4 0 63.4 0 63.4 3 60 3.4 54L0 56Z', '#8a5a2a']],
  lauwer:   [['M-5 49C-5.6 42 5.6 42 5 49 3 45.6-3 45.6-5 49Z', '#7a4220'], ['M-5.6 49C-7 45-5 41.6-1 41L-1.6 43.2C-4 44-5 46-5.6 49ZM5.6 49C7 45 5 41.6 1 41L1.6 43.2C4 44 5 46 5.6 49Z', '#7fce4e'], [rond(0, 42, 1.2), GOUD]],
  holkroon: [['M-5.4 48C-5.4 42 5.4 42 5.4 48L6 57 0 60-6 57Z', 'm'], ['M-3.6 49H3.6L2.4 56.6H-2.4Z', '#100c18'], [`${rond(-1.6, 51.4, .8)}${rond(1.6, 51.4, .8)}`, 't'], ['M-5.6 44.4-6.4 37.6-3 41 0 35.6 3 41 6.4 37.6 5.6 44.4Z', '#8a82a0']],
  hoorns:   [['M-5.2 48C-5.2 40.6 5.2 40.6 5.2 48L4.6 57 0 59.6-4.6 57Z', 'h'], ['M-4.8 44C-10 43-13 38-12 31-9.6 36-7 38-3.6 40.6ZM4.8 44C10 43 13 38 12 31 9.6 36 7 38 3.6 40.6Z', '#e6d6b0'], ['M-4 49.6-.8 51.2V53L-3.6 51.8ZM4 49.6.8 51.2V53L3.6 51.8Z', '#ffb03a']],
  kap:      [['M-6.6 60C-8 46-5 39.6 0 39 5 39.6 8 46 6.6 60L4.4 58C5.4 48 3 45 0 45-3 45-5.4 48-4.4 58Z', 'm']],
  kam:      [['M-5 48C-5 41 5 41 5 48L5 57 3 58 2.6 51H.9V54H-.9V51H-2.6L-3 58-5 57Z', 'h'], ['M-1.5 42.4C-3 36-1 32 4 31 8 34 7.6 40 5 45 3.6 41.6 1.6 41.4-1.5 42.4Z', '#d83a48']],
  kroon:    [['M-5 49C-5.6 43.6 5.6 43.6 5 49 3 46.6-3 46.6-5 49Z', '#6a4020'], ['M-5.4 46.4-6.4 38.6-2.8 42 0 36.8 2.8 42 6.4 38.6 5.4 46.4Z', GOUD], [rond(0, 43.8, 1.1), '#e2343e'], ['M-3.4 54.6C-3 60 0 62 0 62 0 62 3 60 3.4 54.6L0 56.4Z', '#6a4020']],
  tulband:  [['M-6.4 48C-8 41-3 37.6 0 37.6 3 37.6 8 41 6.4 48 3 45.4-3 45.4-6.4 48Z', '#fbf0d8'], ['M-5.6 43C-2 41 2 44 5.8 41.6L6.4 44C2 46.4-2 43.4-6.2 45.6Z', 'm'], [rond(0, 42.4, 1.3), '#e4663a'], ['M0 41C-1 36 1 33 3.4 32 3.6 35.6 2.4 39 0 41Z', '#46c8b4'], ['M-2.6 55.6C-2 59.6 0 61 0 61 0 61 2 59.6 2.6 55.6Z', '#2a1c18']],
};
const met = (l, m) => l.map(([d, k, i]) => ({ d, k, i, m }));
/** Alle stukken glas van de figuur, van achter naar voren. `t`: hoe ver in zijn gebaar. */
export function figuur(id, t = 0) {
  const e = EDEN[id] || EDEN.geen, kl = { h: e.harnas, m: e.mantel, t: e.teken };
  const uit = [];
  // De stralenkrans, met pitjes.
  uit.push({ d: rond(0, 49, 12.6), k: e.halo }); uit.push({ d: rond(0, 49, 9.8), k: e.licht });
  const wijd = 1 + t * .16;
  uit.push({ d: 'M-9 62C-19 72-23 98-22 119L22 119C23 98 19 72 9 62Z', k: e.mantel, i: 'M-12 70C-16 84-17 102-16.4 119M12 70C16 84 17 102 16.4 119M-19 96-14 119M19 96 14 119', m: { s: [wijd, 1], o: [0, 0] } });
  for (const s of [-1, 1]) uit.push(...met([['M1.6 101H9.4L8 117.4H2.6Z', e.harnas, 'M2 108.6H8.6'], ['M2.2 116H8.4L10.6 121H1.8Z', e.harnas]], { s: [s, 1] }));
  uit.push({ d: 'M-9 62C-11 76-9.4 84-12.4 106L-4 108.6 0 106.4 4 108.6 12.4 106C9.4 84 11 76 9 62 4 65-4 65-9 62Z', k: e.kleed, i: 'M-5.6 88C-6.4 95-7 101-7.4 107M5.6 88C6.4 95 7 101 7.4 107M0 88V106' });
  uit.push({ d: 'M0 67 2 72.4 7.4 74.4 2 76.4 0 81.8-2 76.4-7.4 74.4-2 72.4Z', k: e.teken });
  uit.push({ d: 'M-9.8 83.4C-4 85.4 4 85.4 9.8 83.4L10 87C4 89-4 89-10 87Z', k: LEER }); uit.push({ d: rond(0, 86.4, 2.2), k: GOUD });
  // Hoofd.
  uit.push({ d: 'M-2.4 56H2.4V63H-2.4Z', k: HUID }); uit.push({ d: 'M-4.5 48C-4.7 56-2.2 59.4 0 59.4 2.2 59.4 4.7 56 4.5 48 4.5 43-4.5 43-4.5 48Z', k: HUID, i: 'M-3 49.8C-2.4 49.2-1.4 49.2-.9 49.8M3 49.8C2.4 49.2 1.4 49.2.9 49.8M-2.4 51.2H-1.4M1.4 51.2H2.4M0 50.6-.7 54H.6M-1.5 56.2C-.6 56.8.6 56.8 1.5 56.2' });
  uit.push(...HOOFD[e.hoofd].map(([d, k]) => ({ d, k: kl[k] || k })));
  // Armen, met wat erin ligt. Het ding gaat achter de hand.
  const arm = (a, s) => {
    const s1 = a.s(t) * RAD, s2 = s1 + a.e(t) * RAD, L = 12, sx = 10 * s, sy = 66;
    const ex = sx + s * Math.sin(s1) * L, ey = sy + Math.cos(s1) * L, hx = ex + s * Math.sin(s2) * L, hy = ey + Math.cos(s2) * L;
    const bov = { d: 'M-3.3-1C-3.4 5-2.8 10-2.5 13H2.5C2.8 10 3.4 5 3.3-1 2-3.4-2-3.4-3.3-1Z', k: e.kleed, m: { o: [sx, sy], r: -s * s1 } };
    const ond = { d: 'M-2.7-1.4H2.7L2 11H-2Z', k: e.harnas, i: 'M-2.4 3H2.4', m: { o: [ex, ey], r: -s * s2 } };
    const hand = { d: rond(0, 0, 2.5), k: a.ding === 'duif' || !a.ding ? HUID : e.harnas, m: { o: [hx, hy] } };
    const ding = a.ding ? met(DING[a.ding], { o: [hx, hy], r: s * a.h(t) * RAD, s: [s, 1] }) : a.schild ? met(SCHILD[a.schild], { o: [hx, hy + 1] }) : [];
    const schouder = [{ d: 'M-5-1.6C-4.6-5.6 4.6-5.6 5-1.6 5 1.4 3 3 0 3.2-3 3-5 1.4-5-1.6Z', k: e.harnas, i: 'M-4.2.2C-2 1.6 2 1.6 4.2.2', m: { o: [sx, sy - .6], r: s * .2 } }];
    return a.schild ? [bov, ond, hand, ...ding, ...schouder] : [bov, ...ding.filter(() => a.h(t) < 90), ond, ...ding.filter(() => a.h(t) >= 90), hand, ...schouder];
  };
  uit.push(...arm(e.l, -1), ...arm(e.r, 1));
  return uit;
}
/** Waar de punt van zijn wapen of zijn hand nu is, voor het licht dat eruit komt. */
export function top(id, t) {
  const a = (EDEN[id] || EDEN.geen).r, s1 = a.s(t) * RAD, s2 = s1 + a.e(t) * RAD, h = a.h(t) * RAD, x = 10 + (Math.sin(s1) + Math.sin(s2)) * 12, y = 66 + (Math.cos(s1) + Math.cos(s2)) * 12;
  const l = { zwaard: 38, gebroken: 20, krom: 33, speer: 44, vlag: 42, toorts: 20, staf: 38, scepter: 26, duif: 8 }[a.ding] || 0; return [Math.max(-38, Math.min(38, x + Math.sin(h) * l)), Math.max(14, y - Math.cos(h) * l)];
}

// ── Schilderen ───────────────────────────────────────────────────────────────
const _pad = new Map(), pad = (d) => { if (!_pad.has(d)) _pad.set(d, new Path2D(d)); return _pad.get(d); };
const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** Een tint lichter (f > 0) of donkerder. */
export const tint = (h, f) => { const v = f > 0 ? 255 : 0, a = Math.abs(f); return `rgb(${hex(h).map(c => Math.round(mix(c, v, a))).join(',')})`; };
const veelhoek = (c, l) => { c.beginPath(); l.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
const LOOD = '#0b0a10';
let _korrel = null;
// Glas is nooit effen: strepen, belletjes, een dikkere hoek.
function korrel() {
  if (_korrel) return _korrel; const k = _korrel = document.createElement('canvas'); k.width = 300; k.height = 450; const c = k.getContext('2d'); c.fillStyle = '#808080'; c.fillRect(0, 0, 300, 450);
  for (let i = 0; i < 420; i++) { const x = ruis(i) * 300, y = ruis(i + 999) * 450, l = 12 + ruis(i + 77) * 54; c.strokeStyle = ruis(i + 5) > .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.1)'; c.lineWidth = .6 + ruis(i + 31) * 4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .3, y + l * .5, x + (ruis(i + 3) - .5) * 14, y + l); c.stroke(); }
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,255,${.1 + ruis(i + 60) * .2})`; c.beginPath(); c.arc(ruis(i + 12) * 300, ruis(i + 555) * 450, .5 + ruis(i + 8) * 1.1, 0, TAU); c.fill(); }
  return k;
}
function stuk(c, p, i = 0) {
  c.save(); if (p.m) { if (p.m.o) c.translate(...p.m.o); if (p.m.r) c.rotate(p.m.r); if (p.m.s) c.scale(...p.m.s); }
  const d = pad(p.d); c.fillStyle = tint(p.k, (ruis(i + p.d.length) - .5) * .12); c.fill(d);
  if (p.i) { c.strokeStyle = 'rgba(20,12,16,.62)'; c.lineWidth = .55; c.stroke(pad(p.i)); }
  c.strokeStyle = LOOD; c.lineWidth = 1.05; c.lineJoin = 'round'; c.stroke(d); c.restore();
}
// Onder de figuur: drie ronde ruiten met wat je nog hebt. Leeg glas is dof.
const TEKENS = {
  smite: 'M0-7 1.6-2.6 1.3 2.6H3.6V4.4H.9V7.4H-.9V4.4H-3.6V2.6H-1.3L-1.6-2.6Z',
  handen: 'M-6.4-1.4H6.4C6 3 3.4 5 1.4 5.4L3.6 7.4H-3.6L-1.4 5.4C-3.4 5-6 3-6.4-1.4ZM0-7.6C2-5 1.8-3.4 0-2.6-1.8-3.4-2-5 0-7.6Z',
  kracht: 'M0-7.4 1.7-2.4 7-2.2 2.8 1 4.3 6.2 0 3.2-4.3 6.2-2.8 1-7-2.2-1.7-2.4Z',
};
function medaillon(c, e, x, y, { id, vol }) {
  c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, 10.6, 0, TAU); c.fillStyle = vol > 0 ? tint(e.halo, -.12) : '#3a3b44'; c.fill(); c.strokeStyle = LOOD; c.lineWidth = 1.3; c.stroke();
  // Zo vol als je voorraad: het glas vult zich van onderen.
  c.save(); c.beginPath(); c.arc(0, 0, 8.6, 0, TAU); c.fillStyle = '#1c1d26'; c.fill(); c.clip(); c.fillStyle = tint(e.rand[1], .16); c.fillRect(-9, 8.6 - 17.2 * vol, 18, 17.2 * vol); c.restore();
  c.beginPath(); c.arc(0, 0, 8.6, 0, TAU); c.lineWidth = .9; c.stroke(); c.fillStyle = vol > 0 ? '#fff2c4' : '#6c6d78'; const d = pad(TEKENS[id]); c.fill(d); c.lineWidth = .7; c.stroke(d); c.restore();
}
/**
 * Tekent het raam in eenheden (de aanroeper zet schaal en plek).
 * `level`: zoveel randruiten zijn gevuld. `t`: het gebaar van de figuur. `figLicht`: 0-1.
 */
export function schilder(c, id, { level = 20, t = 0, figLicht = 0, aan = 1, medaillons = [] } = {}) {
  const e = EDEN[id] || EDEN.geen; c.save(); veelhoek(c, omtrek(0)); c.fillStyle = LOOD; c.fill();
  c.save(); veelhoek(c, omtrek(8)); c.clip();
  VELD[e.veld]().forEach(([p, k], i) => { veelhoek(c, p); c.fillStyle = tint(e.glas[((k % e.glas.length) + e.glas.length) % e.glas.length], (ruis(i * 3.7) - .55) * .34); c.fill(); c.strokeStyle = LOOD; c.lineWidth = .85; c.stroke(); });
  // Onderaan een voet van donkerder glas, waar hij op staat.
  c.fillStyle = tint(e.mantel, -.35); c.fillRect(-43, 121, 86, 30); c.strokeStyle = LOOD; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-43, 121); c.lineTo(43, 121); c.moveTo(-43, 124.6); c.lineTo(43, 124.6); c.stroke();
  for (let i = -5; i < 5; i++) { c.fillStyle = tint(i % 2 ? e.rand[0] : e.rand[1], .1); c.fillRect(i * 8.6 + .5, 121.7, 7.6, 2.3); }
  medaillons.forEach((m, i) => medaillon(c, e, (i - (medaillons.length - 1) / 2) * 27, 137, m));
  figuur(id, t).forEach((p, i) => stuk(c, p, i));
  c.restore();
  rand().forEach((p, i) => { veelhoek(c, p); c.fillStyle = i < level ? tint(e.rand[(i >> 1) % 2], (ruis(i + 40) - .3) * .3) : '#23242c'; c.fill(); c.strokeStyle = LOOD; c.lineWidth = 1; c.stroke();
    if (i < level) { const x = p.reduce((s, q) => s + q[0], 0) / p.length, y = p.reduce((s, q) => s + q[1], 0) / p.length; c.fillStyle = GOUD; c.beginPath(); c.arc(x, y, 1.5, 0, TAU); c.fill(); c.lineWidth = .6; c.stroke(); } });
  // Licht en korrel over alles heen: midden boven het felst.
  veelhoek(c, omtrek(1)); c.clip();
  c.globalCompositeOperation = 'overlay'; c.drawImage(korrel(), -50, 0, 100, 150);
  c.globalCompositeOperation = 'multiply'; const g = c.createRadialGradient(0, 46, 8, 0, 56, 100); const v = (x) => { const n = Math.round(255 * Math.min(1, x * aan)); return `rgb(${n},${n},${n})`; };
  g.addColorStop(0, v(1)); g.addColorStop(.5, v(.86)); g.addColorStop(1, v(.46)); c.fillStyle = g; c.fillRect(-50, 0, 100, 150);
  if (figLicht > 0) { c.globalCompositeOperation = 'lighter'; const h = c.createRadialGradient(0, 74, 2, 0, 80, 48); h.addColorStop(0, tint(e.licht, 0).replace('rgb', 'rgba').replace(')', `,${.42 * figLicht})`)); h.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = h; c.fillRect(-50, 0, 100, 150); }
  c.restore();
}
