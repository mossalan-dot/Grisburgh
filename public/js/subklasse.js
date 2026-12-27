// ── Wat je subclass met je klassespel doet ──
//
// De klassespellen lijken op je class; je subclass kleurt ze in. De kleuren en het
// patroon komen uit `dobbel-subklassen.js`, zodat je dobbelstenen en je spel bij
// elkaar horen, en een subclass die hier geen eigen tekening heeft toch zijn kleur
// krijgt. Wat elk spel er zelf bij tekent staat in een lijst: hier voor de Bard en
// de Artificer, in `paden.js` voor de Monk, in `cirkels.js` voor de Druid en in
// `sluiers.js` voor de Rogue. De eerste regel die past wint.
import { PATROON, SUB, zoekSub } from './dobbel-subklassen.js?v=2';

const reeks = (zaad) => { let z = 7; for (const c of String(zaad)) z = (z * 31 + c.charCodeAt(0)) % 4294967296; return () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; }; };
/** Kleur, inkt, lijn en patroon van een subclass; `null` als we hem niet kennen. */
export function stijl(klasse, sub) {
  const s = zoekSub(klasse, sub), r = s && SUB[klasse][s]; if (!r) return null;
  return { sleutel: s, naam: s.split('|')[0], kleur: `#${r[0]}`, inkt: `#${r[1]}`, patroon: r[2], lijn: `#${r[3]}` };
}
export const zoek = (lijst, sub) => lijst.find(x => x.re.test(String(sub || ''))) || null;
/** Meng twee kleuren: `f` 0 is de eerste, 1 de tweede. */
export const meng = (a, b, f) => { const u = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), p = u(a), q = u(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * f).toString(16).padStart(2, '0')).join('')}`; };

// De patronen tekenen op een canvas. Deze pen kent dezelfde woorden, maar schrijft
// ze op als het `d` van een svg-pad.
class Pen {
  constructor() { this.d = ''; }
  s(l, ...n) { this.d += l + n.map(x => Math.round(x * 10) / 10).join(' '); }
  moveTo(x, y) { this.s('M', x, y); } lineTo(x, y) { this.s(this.d ? 'L' : 'M', x, y); }
  quadraticCurveTo(...n) { this.s('Q', ...n); } bezierCurveTo(...n) { this.s('C', ...n); } closePath() { this.d += 'Z'; }
  rect(x, y, b, h) { this.s('M', x, y); this.d += `h${b}v${h}h${-b}Z`; }
  arc(x, y, r, van, tot, terug) { this.ellipse(x, y, r, r, 0, van, tot, terug); }
  ellipse(x, y, a, b, draai, van, tot, terug = false) {
    const T = Math.PI * 2; let w = tot - van; if (Math.abs(w) >= T) w = Math.sign(w) * T; else if (terug && w > 0) w -= T; else if (!terug && w < 0) w += T;
    const n = Math.max(1, Math.ceil(Math.abs(w) / 2)), p = (h) => [x + a * Math.cos(h) * Math.cos(draai) - b * Math.sin(h) * Math.sin(draai), y + a * Math.cos(h) * Math.sin(draai) + b * Math.sin(h) * Math.cos(draai)];
    this.lineTo(...p(van)); for (let i = 1; i <= n; i++) { this.s('A', a, b, draai * 180 / Math.PI); this.d += ` 0 ${w > 0 ? 1 : 0} `; this.d += p(van + w * i / n).map(v => Math.round(v * 10) / 10).join(' '); }
  }
}
/** Het patroon van een subclass als svg-pad, in een vak van 200 bij 200 rond het midden. */
export function patroonPad(naam, zaad = naam) {
  const p = window._dobbel3d?.PATROON?.[naam] || PATROON[naam]; if (!p?.teken) return ''; const pen = new Pen(); p.teken(pen, reeks(zaad));
  return `<path d="${pen.d}" ${p.vul ? `fill="currentColor"${p.evenodd ? ' fill-rule="evenodd"' : ''}` : `fill="none" stroke="currentColor" stroke-width="${p.dik}" stroke-linecap="round" stroke-linejoin="round"`}/>`;
}

// ── Het vaandel ── voor de medaillekast: het doek van je subclass, met franje.
let _nr = 0;
export function vaandel(klasse, sub, icoon = '') {
  const s = stijl(klasse, sub); if (!s) return ''; const id = `vd${++_nr}`, donker = meng(s.kleur, '#000000', .42), licht = meng(s.kleur, '#ffffff', .16), doek = 'M10 14H90V122L50 142L10 122Z';
  return `<svg class="mk-vaandel" viewBox="0 0 100 158" role="img" aria-label="Vaandel van ${s.naam}">
    <defs><linearGradient id="${id}"><stop offset="0" stop-color="${donker}"/><stop offset=".24" stop-color="${licht}"/><stop offset=".5" stop-color="${s.kleur}"/><stop offset=".74" stop-color="${licht}"/><stop offset="1" stop-color="${donker}"/></linearGradient><clipPath id="${id}k"><path d="${doek}"/></clipPath></defs>
    <path d="M14 126L50 145L86 126" fill="none" stroke="#d9a93f" stroke-width="13" stroke-dasharray="2.4 1.5"/>
    <path d="${doek}" fill="url(#${id})"/><g clip-path="url(#${id}k)" color="${s.lijn}" opacity=".9"><g transform="translate(50 66) scale(.56)">${patroonPad(s.patroon, s.sleutel)}</g></g>
    <path d="M15 19H85V119L50 136.500L15 119Z" fill="none" stroke="#e7c272" stroke-width="1.6"/>
    <circle cx="50" cy="66" r="17" fill="${meng(s.kleur, '#000000', .25)}" stroke="#e7c272" stroke-width="2"/><g class="mk-vaandel-teken" color="${s.inkt}">${icoon.replace('<svg ', '<svg x="39" y="55" width="22" height="22" viewBox="0 0 24 24" ')}</g>
    <path d="M3 11H97" stroke="#8a5a1c" stroke-width="6" stroke-linecap="round"/><path d="M4 9.500H96" stroke="#f0cf8a" stroke-width="1.5" stroke-linecap="round"/><circle cx="3" cy="11" r="4.500" fill="#d9a93f"/><circle cx="97" cy="11" r="4.500" fill="#d9a93f"/></svg>`;
}

// ── De Bard ── het gordijn, en wat er in plaats van noten naar het portret vliegt.
// `vorm` is getekend in een vak van 24 bij 24.
export const COLLEGE = [
  { re: /lore/i,      doek: ['#1c1838', '#37306a', '#483f86'], licht: '#d8c4ff', wat: 'bladzijden', vorm: '<path d="M12 6C9 3.500 5 3.500 2 4.500V19c3-1 7-1 10 1.500C15 18 19 18 22 19V4.500C19 3.500 15 3.500 12 6Z"/><path class="d" d="M12 6V20.500M4.500 8.500 9.500 9M4.500 12 9.500 12.500M14.500 9 19.500 8.500M14.500 12.500 19.500 12"/>' },
  { re: /dance/i,     doek: ['#5a1434', '#9c2c5c', '#c24a78'], licht: '#ffc8a0', wat: 'linten', vorm: '<path d="M2 8C6 1 11 3 11 8S7 16 10 19 20 20 22 13C19 17 15 17 14 14S17 6 13 3 4 2 2 8Z"/>' },
  { re: /glamour/i,   doek: ['#3f1450', '#7a3190', '#a34fb8'], licht: '#ffc4f0', wat: 'vlinders', vorm: '<path d="M12 9C10 3 3 2 2 5s2 8 7 8c-4 1-5 5-3 7s5 0 6-5c1 5 4 7 6 5s1-6-3-7c5 0 8-5 7-8s-8-2-10 4Z"/><path class="d" d="M12 8V18M12 8 10 4M12 8 14 4"/>' },
  { re: /valor/i,     doek: ['#4a0f12', '#8a2422', '#a93a30'], licht: '#f2cc6a', wat: 'schilden', vorm: '<path d="M12 2C15 4 18 4.500 21 4.500C21 13 18 19 12 22C6 19 3 13 3 4.500C6 4.500 9 4 12 2Z"/><path class="d" d="M12 5V18.500M6 10H18"/>' },
  { re: /whispers/i,  doek: ['#0f0d16', '#25202f', '#362f45'], licht: '#a894d4', wat: 'ogen', vorm: '<path fill-rule="evenodd" d="M1 12C5 5 19 5 23 12C19 19 5 19 1 12ZM12 7.500A4.500 4.500 0 1 0 12 16.500A4.500 4.500 0 1 0 12 7.500Z"/><ellipse cx="12" cy="12" rx="1.300" ry="3.500"/>' },
  { re: /creation/i,  doek: ['#0d1c3c', '#1f3f74', '#2f5c98'], licht: '#ffd070', wat: 'planeten', vorm: '<circle cx="12" cy="12" r="6"/><path fill-rule="evenodd" d="M4.500 11C0 15-.500 18 3 18.500 8 19 17 14 21 9.500 25 5 22 4 17.500 6 21 5.500 21 7 18 10 14 14 7 17.500 4.500 16.500 3 16 3 14 5 12Z"/>' },
  { re: /eloquence/i, doek: ['#4c3508', '#8a6414', '#b0862a'], licht: '#fff0b0', wat: 'ganzenveren', vorm: '<path d="M3 22C5 12 11 4 22 2C22 10 17 16 9 17C8 18 6 20 4.500 22Z"/><path class="d" d="M4 21C8 14 13 9 19 5"/>' },
  { re: /spirits/i,   doek: ['#10262c', '#24464f', '#36656e'], licht: '#a4e8dc', wat: 'tarotkaarten', vorm: '<rect x="5" y="2" width="14" height="20" rx="2"/><path class="d" d="M7.500 4.500H16.500V19.500H7.500ZM12 8 13.200 11 16 12 13.200 13 12 16 10.800 13 8 12 10.800 11Z"/>' },
  { re: /moon/i,      doek: ['#111a34', '#29365c', '#3f4f7c'], licht: '#e6ecff', wat: 'manen', vorm: '<path d="M15 2A10 10 0 1 0 22 16A8.500 8.500 0 1 1 15 2Z"/><path d="M19 4 19.800 6.200 22 7 19.800 7.800 19 10 18.200 7.800 16 7 18.200 6.200Z"/>' },
  { re: /swords/i,    doek: ['#20262e', '#434e5c', '#5a6777'], licht: '#e4ecf6', wat: 'werpdolken', vorm: '<path d="M22 2 20.500 7 11 15.500 8.500 13 17 3.500ZM9.500 12 12 14.500 10.700 15.800 11.500 16.600 10 18 8.600 16.700 5.500 20A2 2 0 1 1 4 18.500L7.300 15.400 6 14 7.400 12.500 8.200 13.300Z"/>' },
  { re: /tragedy/i,   doek: ['#1a0a10', '#3f1622', '#5c2432'], licht: '#ff9a94', wat: 'treurmaskers', vorm: '<path fill-rule="evenodd" d="M3 4C9 2.500 15 2.500 21 4C22 14 18 21 12 22C6 21 2 14 3 4ZM6 9.500 10.500 7.500 9.500 11ZM18 9.500 13.500 7.500 14.500 11ZM8 18C10 14.500 14 14.500 16 18 14 16.500 10 16.500 8 18Z"/>' },
  { re: /satire/i,    doek: ['#12351f', '#2a6a44', '#3c8a5c'], licht: '#ffc46a', wat: 'narrenmaskers', vorm: '<path fill-rule="evenodd" d="M3 4C9 2.500 15 2.500 21 4C22 14 18 21 12 22C6 21 2 14 3 4ZM5.500 11C6.500 8 9 8 10 11 8.500 9.800 7 9.800 5.500 11ZM18.500 11C17.500 8 15 8 14 11 15.500 9.800 17 9.800 18.500 11ZM7 14.500C10 16.500 14 16.500 17 14.500 16 20 8 20 7 14.500Z"/>' },
];
/** Het college van een Bard; een onbekende krijgt een gordijn in zijn eigen kleur en gewone noten. */
export function college(sub) {
  const c = zoek(COLLEGE, sub); if (c) return c; const s = stijl('bard', sub); return s ? { doek: [meng(s.kleur, '#000000', .55), meng(s.kleur, '#000000', .15), meng(s.kleur, '#ffffff', .12)], licht: s.lijn, vorm: '' } : null;
}
export const vormSvg = (vorm, klas = '') => `<svg class="icon lb-vorm ${klas}" viewBox="0 0 24 24" aria-hidden="true">${vorm}</svg>`;
/** Wat er boven het podium hangt en langzaam beweegt: twee slingers en een paar losse. */
export function decor(c) {
  if (!c?.vorm) return ''; const uit = [];
  for (const k of [0, 1]) for (let i = 0; i < 6; i++) { const t = i / 5, x = 1.5 + t * 25, y = 3 + Math.sin(t * Math.PI * .92) * 13 + (1 - t) * 3; uit.push([k ? 100 - x : x, y, 17 + (i % 3) * 5, i * 1.3 + k * 2]); }
  for (const [x, y, m] of [[7, 44, 30], [93, 40, 26], [4, 66, 20], [96, 70, 32], [11, 84, 18], [89, 88, 22]]) uit.push([x, y, m, x + y]);
  return `<div class="lb-decor" aria-hidden="true">${uit.map(([x, y, m, d]) => `<i style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;--m:${m}px;--d:${(d % 7).toFixed(1)}s;--h:${Math.round((d * 53) % 50 - 25)}deg">${vormSvg(c.vorm)}</i>`).join('')}</div>`;
}

// ── De Artificer ── de kleur van zijn blauwdruk, en wat hij in de kantlijn krabbelt.
// Zelfde vel als de blauwdruk: 356 bij 248 rond het midden. `kant` is linksonder, rechtsboven,
// en wat ertussen loopt; de hoeken worden iets verkleind, zodat ze geen label raken.
const rond = (n, f) => Array.from({ length: n }, (_, i) => f(i * Math.PI * 2 / n, i)).join(''), p1 = (x) => Math.round(x * 10) / 10;
export const ATELIER = [
  { re: /alchemist/i, vel: ['#2f7a52', '#0f3a26'], lijn: '#c6f7d0', kant: [`<path d="M-160 96H-120M-151 96V78A18 18 0 1 1 -129 78V96M-146 64V38H-150M-134 64V38H-130M-150 38H-130M-155 78C-148 74-142 82-136 78S-128 76-125 78"/><path d="M-140 38C-140 22-118 20-104 28L-86 46M-92 40V58H-80V40"/><circle cx="-146" cy="84" r="2"/><circle cx="-138" cy="88" r="3"/><circle cx="-133" cy="82" r="1.500"/>`, `<path d="M134-108H150M137-108V-88L122-62A5 5 0 0 0 127-55H157A5 5 0 0 0 162-62L147-88V-108M129-74H155"/><circle cx="138" cy="-64" r="3"/><circle cx="147" cy="-68" r="2"/><circle cx="142" cy="-84" r="2"/>`, ``] },
  { re: /armou?rer/i, vel: ['#5a7088', '#25323f'], lijn: '#e2ecf6', kant: [`<path d="M-158 96V62L-150 50V28A4 4 0 0 1 -142 28V48M-142 48V20A4 4 0 0 1 -134 20V48M-134 48V24A4 4 0 0 1 -126 24V52M-126 52 -118 42A4 4 0 0 1 -112 47L-122 66V96ZM-158 70H-122M-158 82H-122M-150 40H-142M-142 34H-134M-134 36H-126"/>`, `<path d="M142-112C124-112 118-98 118-82V-58L136-48H148L166-58V-82C166-98 160-112 142-112ZM118-82H138L142-74 146-82H166M142-74V-50M124-66H134M150-66H160M124-60H134M150-60H160M142-112V-120"/>`, ``] },
  { re: /artillerist/i, vel: ['#8a4630', '#3e170e'], lijn: '#ffdcb4', kant: [`<circle cx="-142" cy="86" r="12"/><circle cx="-142" cy="86" r="3"/><path d="M-142 74V98M-154 86H-130M-160 72 -112 46A5 5 0 0 0 -118 34L-164 56A9 9 0 0 0 -160 72ZM-122 36 -115 49M-140 45 -134 58"/>`, `<circle cx="136" cy="-90" r="22"/><circle cx="136" cy="-90" r="12"/><path d="M136-120V-60M106-90H166"/>`, `<path d="M-104 34C-60-40 10-116 110-100" stroke-dasharray="3 6"/>`] },
  { re: /battle smith/i, vel: ['#4d5a72', '#1f2636'], lijn: '#ffdca4', kant: [`<path d="M-162 60H-112C-112 70-122 72-128 72V84H-118V94H-156V84H-146V72C-156 72-162 68-162 60ZM-146 44 -122 32M-152 34 -138 28 -132 42 -146 48Z"/>`, `<path d="M112-66V-84L122-94H150L156-104 160-96 168-92V-86L158-80V-66M112-66 108-50M120-68 122-50M150-68 148-50M158-66 162-50M112-84 104-96M122-94V-74H150V-94M130-84H142M160-90V-90.500"/>`, ``] },
  { re: /cartographer/i, vel: ['#8c6a3a', '#40290f'], lijn: '#ffe9bd', kant: [`<g transform="translate(-136 68)"><circle r="24"/><circle r="19"/><path d="M0-30 5-5 30 0 5 5 0 30-5 5-30 0-5-5Z"/>${rond(16, (h) => `<path d="M${p1(19 * Math.cos(h))} ${p1(19 * Math.sin(h))}L${p1(24 * Math.cos(h))} ${p1(24 * Math.sin(h))}"/>`)}</g>`, `<path d="M96-112C116-96 104-82 122-74S160-78 176-60M112-118C128-104 124-92 136-86S162-90 176-76M132-120C140-110 142-102 150-98S168-100 176-92"/><path d="M12 107 22 117M22 107 12 117M84-104 90-114 96-104ZM74-92 82-104 90-92Z"/>`, `<path d="M-100 104C-70 92-60 112-34 104S0 106 14 112" stroke-dasharray="6 5"/>`] },
  { re: /reanimator/i, vel: ['#3a6a58', '#0d241d'], lijn: '#b8ffc4', kant: [`<path d="M-140 24V96"/><path d="M-140 34C-162 28-166 44-160 52M-140 34C-118 28-114 44-120 52M-140 46C-160 42-164 56-158 64M-140 46C-120 42-116 56-122 64M-140 58C-158 56-160 68-154 74M-140 58C-122 56-120 68-126 74M-140 70C-152 70-154 78-150 82M-140 70C-128 70-126 78-130 82"/><path d="M-154 98C-150 88-130 88-126 98"/>`, `<path d="M124-56V-100M156-56V-100M116-56H164M118-66H130M118-74H130M118-82H130M118-90H130M150-66H162M150-74H162M150-82H162M150-90H162"/><circle cx="124" cy="-107" r="7"/><circle cx="156" cy="-107" r="7"/><path d="M131-108 138-114 136-106 144-110 142-102 149-107"/>`, ``] },
];
export function atelier(sub) { const a = zoek(ATELIER, sub); if (a) return a; const s = stijl('artificer', sub); return s ? { vel: [meng(s.kleur, '#ffffff', .1), meng(s.kleur, '#000000', .5)], lijn: meng(s.lijn, '#ffffff', .4), kant: '' } : null; }
export const kantlijn = (a) => (a?.kant ? `<svg class="wb-kant" viewBox="-178 -124 356 248" aria-hidden="true" style="color:${a.lijn}"><g transform="translate(-172 112) scale(.86) translate(172 -112)">${a.kant[0]}</g><g transform="translate(174 -119) scale(.74) translate(-174 119)">${a.kant[1]}</g>${a.kant[2]}</svg>` : '');
