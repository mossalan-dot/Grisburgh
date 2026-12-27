// ── Wie er door het donker sluipt ──
//
// De Rogue van bovenaf, in vakjes gemeten: hij kijkt naar rechts, zijn kap ligt op
// het midden. Per subclass zijn mantel, wat hij op zijn hoofd heeft, wat hij in zijn
// hand houdt, wat er achter hem blijft liggen (`spoor`) en welke kleur de haal van
// zijn wapen heeft. `extra` tekent wat er met hem meekomt.
import { meng, stijl, zoek } from './subklasse.js?v=1';

const T = Math.PI * 2;
const bol = (c, x, y, r, k) => { c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); };
export const GEWOON = { mantel: '#251e38', rand: '#7a6ba3', kap: '#453a66', kapRand: '#9484c0', wapen: 'dolk', haal: '#c23a4a' };
const KLEUR = (mantel, rand, kap, kapRand, haal) => ({ mantel, rand, kap, kapRand, haal });
const schedel = (c, x, y, m, k) => { c.save(); c.translate(x, y); bol(c, 0, 0, m, k); c.fillRect(-m * .1, -m * .55, m * 1.35, m * 1.1); for (const s of [-1, 1]) bol(c, m * .35, s * m * .42, m * .27, '#1a0508'); c.restore(); };
export const SLUIERS = [
  { re: /thief/i, ...KLEUR('#3b2c14', '#c8a04e', '#5f4720', '#e4be6a', '#ffd35a'), wapen: 'dolk', spoor: 'munt', extra(c, t) { // De buit op zijn rug.
    c.fillStyle = '#a5793e'; c.strokeStyle = '#50330f'; c.lineWidth = .02; c.beginPath(); c.ellipse(-.25, 0, .15 + Math.sin(t * 9) * .006, .175, 0, 0, T); c.fill(); c.stroke(); c.fillStyle = '#7a5424'; c.beginPath(); c.ellipse(-.1, 0, .035, .07, 0, 0, T); c.fill(); for (const [x, y] of [[-.3, .06], [-.22, -.08], [-.32, -.05]]) bol(c, x, y, .022, '#ffe08a'); } },
  { re: /swashbuckler/i, ...KLEUR('#6e1430', '#f08a9c', '#2a1a22', '#f0c070', '#ffb890'), wapen: 'rapier', hoofd: 'hoed', spoor: 'lint' },
  { re: /trickster/i, ...KLEUR('#241d5c', '#9a8cff', '#3f3390', '#c4b8ff', '#c48cff'), wapen: 'dolk', spoor: 'ster', extra(c, t) { // Een Mage Hand zweeft voor hem uit.
    const x = .5 + Math.sin(t * 1.9) * .05, y = -.3 + Math.cos(t * 1.4) * .05; c.save(); c.translate(x, y); c.globalAlpha *= .8; c.shadowColor = '#8fb4ff'; c.shadowBlur = 14; c.fillStyle = '#b4ccff'; c.beginPath(); c.ellipse(0, 0, .055, .062, 0, 0, T); c.fill(); c.strokeStyle = '#b4ccff'; c.lineWidth = .028; c.lineCap = 'round'; for (const [a, l] of [[-.55, .12], [-.2, .14], [.12, .14], [.45, .12], [1.35, .1]]) { c.beginPath(); c.moveTo(Math.cos(a) * .04, Math.sin(a) * .045); c.lineTo(Math.cos(a) * l, Math.sin(a) * l + Math.sin(t * 5 + a * 4) * .008); c.stroke(); } c.restore(); } },
  { re: /assassin/i, ...KLEUR('#100d11', '#8a1c26', '#1b161c', '#c42c38', '#ff2234'), wapen: 'twee', spoor: 'druppel', extra(c) { c.fillStyle = '#c42c38'; c.beginPath(); c.moveTo(-.1, -.05); c.lineTo(-.4, -.13); c.lineTo(-.36, -.06); c.lineTo(-.42, .01); c.lineTo(-.1, .03); c.fill(); } },
  { re: /soulknife/i, ...KLEUR('#2b1748', '#8f6ae0', '#432873', '#b79cff', '#7ab8ff'), wapen: 'geest', spoor: 'vonk', extra(c, t) { c.save(); c.strokeStyle = '#8fc4ff'; c.lineWidth = .013; for (let i = 0; i < 3; i++) { c.globalAlpha = .5 - i * .13; c.beginPath(); c.arc(.01, 0, .21 + i * .07 + Math.sin(t * 3 + i) * .012, t + i * 2, t + i * 2 + 3.4); c.stroke(); } c.restore(); } },
  { re: /inquisitive/i, ...KLEUR('#4a3a28', '#c4a070', '#6b5236', '#e0c08c', '#ffe6a0'), wapen: 'dolk', hoofd: 'pet', spoor: 'stap', extra(c, t) { // Zijn vergrootglas.
    c.save(); c.translate(.35, -.2); c.rotate(Math.sin(t * 1.3) * .12); c.strokeStyle = '#8a5a24'; c.lineWidth = .035; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.13, .02); c.lineTo(-.03, 0); c.stroke(); bol(c, .06, 0, .085, 'rgba(190,226,255,.5)'); c.strokeStyle = '#e4b85c'; c.lineWidth = .025; c.beginPath(); c.arc(.06, 0, .085, 0, T); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = .012; c.beginPath(); c.arc(.06, 0, .058, 3.6, 4.7); c.stroke(); c.restore(); } },
  { re: /mastermind/i, ...KLEUR('#162a2e', '#6fa8a4', '#234349', '#a4d4d0', '#9adcd4'), wapen: 'dolk', hoofd: 'hoog', spoor: 'draad', extra(c, t) { // Hij trekt aan de touwtjes.
    c.save(); c.strokeStyle = 'rgba(190,236,230,.75)'; c.lineWidth = .011; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(.2, -.18); c.quadraticCurveTo(.38, -.32 - i * .03, .5 + i * .02, -.42 + i * .13 + Math.sin(t * 2 + i) * .02); c.stroke(); bol(c, .5 + i * .02, -.42 + i * .13 + Math.sin(t * 2 + i) * .02, .02, '#d8fffa'); } c.restore(); } },
  { re: /scout/i, ...KLEUR('#2a3c1e', '#8fb45c', '#40592c', '#b8d888', '#c8f07a'), wapen: 'dolk', spoor: 'blad', extra(c) { // De boog over zijn rug, en een koker.
    c.save(); c.rotate(.5); c.strokeStyle = '#a5743a'; c.lineWidth = .035; c.lineCap = 'round'; c.beginPath(); c.arc(.03, 0, .36, 2.2, 4.08); c.stroke(); c.strokeStyle = '#efe6cc'; c.lineWidth = .01; c.beginPath(); c.moveTo(.03 + .36 * Math.cos(2.2), .36 * Math.sin(2.2)); c.lineTo(.03 + .36 * Math.cos(4.08), .36 * Math.sin(4.08)); c.stroke(); c.restore(); c.save(); c.translate(-.2, .1); c.rotate(-.5); c.fillStyle = '#6b431c'; c.fillRect(-.13, -.045, .19, .09); for (const y of [-.03, 0, .03]) { c.fillStyle = '#e8f0d0'; c.fillRect(-.2, y - .011, .08, .022); } c.restore(); } },
  { re: /phantom/i, ...KLEUR('#1c3a40', '#74c8c0', '#2f5d64', '#b4f4ec', '#8affea'), wapen: 'dolk', spoor: 'geest', ijl: .72, extra(c, t) { c.save(); for (let i = 0; i < 3; i++) { const h = Math.sin(t * 1.6 + i * 2.1); c.globalAlpha = .34 - i * .08; c.fillStyle = '#a4fff0'; c.beginPath(); c.moveTo(-.2, -.12); c.quadraticCurveTo(-.45 - i * .1, h * .16, -.68 - i * .13, h * .24); c.quadraticCurveTo(-.42 - i * .1, h * .1 + .06, -.2, .12); c.fill(); } c.restore(); } },
  { re: /scion/i, ...KLEUR('#3a0a10', '#d8483a', '#5c1218', '#ff8468', '#ff4a30'), wapen: 'dolk', spoor: 'druppel', extra(c, t) { // Drie doden, voor Bane, Bhaal en Myrkul.
    for (let i = 0; i < 3; i++) { const h = t * .9 + i * T / 3, x = Math.cos(h) * .39, y = Math.sin(h) * .39; c.save(); c.shadowColor = ['#e8483a', '#b41c2a', '#7ad08a'][i]; c.shadowBlur = 12; schedel(c, x, y, .058, '#f4e4cc'); c.restore(); } } },
  { re: /stealer/i, ...KLEUR('#123844', '#5cc8cc', '#1e5662', '#a0f4f0', '#6af4ec'), wapen: 'geest', spoor: 'ster' },
];
export function sluier(sub) { const s = zoek(SLUIERS, sub); if (s) return { ...GEWOON, ...s }; const d = stijl('rogue', sub); return d ? { ...GEWOON, mantel: meng(d.kleur, '#000000', .3), rand: d.lijn, kap: d.kleur, kapRand: meng(d.lijn, '#ffffff', .3), haal: d.lijn } : GEWOON; }

// ── De losse delen ──
export function wapen(c, soort, t) {
  const lemmet = (y, l, k = '#e8eef4', r = '#4d5866', b = .03) => { c.fillStyle = k; c.strokeStyle = r; c.lineWidth = .012; c.beginPath(); c.moveTo(.26, y - b); c.lineTo(.26 + l, y - b * .3); c.lineTo(.27, y + b * .8); c.closePath(); c.fill(); c.stroke(); };
  if (soort === 'rapier') { c.strokeStyle = '#f0f6fc'; c.lineWidth = .02; c.beginPath(); c.moveTo(.24, .17); c.lineTo(.78, .12); c.stroke(); c.strokeStyle = '#e4b85c'; c.lineWidth = .022; c.beginPath(); c.arc(.23, .17, .06, 0, T); c.stroke(); return; }
  if (soort === 'geest') { c.save(); c.shadowColor = '#5aa4ff'; c.shadowBlur = 16; for (const y of [.17, -.18]) { const l = .27 + Math.sin(t * 7 + y * 9) * .025; c.fillStyle = 'rgba(170,214,255,.95)'; c.beginPath(); c.moveTo(.22, y - .035); c.quadraticCurveTo(.36, y - .05, .24 + l, y); c.quadraticCurveTo(.36, y + .05, .22, y + .035); c.fill(); } c.restore(); return; }
  lemmet(.17, .21); c.fillStyle = '#c9a24a'; c.fillRect(.225, .115, .028, .12); if (soort === 'twee') { lemmet(-.18, .21); c.fillStyle = '#8a1c26'; c.fillRect(.225, -.24, .028, .12); }
}
export function hoofd(c, S, t) {
  if (!S.hoofd) return false;
  if (S.hoofd === 'hoed') { c.fillStyle = S.kap; c.strokeStyle = S.kapRand; c.lineWidth = .02; c.beginPath(); c.ellipse(0, 0, .22, .25, 0, 0, T); c.fill(); c.stroke(); c.fillStyle = '#43303a'; c.beginPath(); c.arc(-.01, 0, .115, 0, T); c.fill(); c.strokeStyle = S.haal; c.lineWidth = .03; c.beginPath(); c.arc(-.01, 0, .12, 0, T); c.stroke(); // De pluim waait achter hem aan.
    const w = Math.sin(t * 6) * .04; c.fillStyle = '#ffe9d0'; c.beginPath(); c.moveTo(.06, .1); c.bezierCurveTo(-.12, .28, -.36, .24 + w, -.46, .1 + w * 2); c.bezierCurveTo(-.3, .14 + w, -.12, .12, .06, .1); c.fill(); }
  if (S.hoofd === 'pet') { c.fillStyle = S.kap; c.strokeStyle = S.kapRand; c.lineWidth = .018; c.beginPath(); c.arc(0, 0, .16, 0, T); c.fill(); c.stroke(); c.fillStyle = '#4a3520'; for (const k of [1, -1]) { c.beginPath(); c.ellipse(k * .16, 0, .055, .1, 0, 0, T); c.fill(); } c.strokeStyle = 'rgba(40,26,12,.55)'; c.lineWidth = .012; c.beginPath(); for (const k of [-.08, 0, .08]) { c.moveTo(-.14, k); c.lineTo(.14, k); c.moveTo(k, -.14); c.lineTo(k, .14); } c.stroke(); bol(c, 0, 0, .025, '#e0c08c'); }
  if (S.hoofd === 'hoog') { c.fillStyle = S.kap; c.strokeStyle = S.kapRand; c.lineWidth = .02; c.beginPath(); c.arc(0, 0, .2, 0, T); c.fill(); c.stroke(); c.fillStyle = '#0e1c1f'; c.beginPath(); c.arc(-.02, 0, .125, 0, T); c.fill(); c.strokeStyle = '#e4b85c'; c.lineWidth = .022; c.beginPath(); c.arc(-.02, 0, .132, 0, T); c.stroke(); }
  return true;
}
/** Wat hij laat liggen: `f` loopt van 0 naar 1 terwijl het verdwijnt. */
export function spoor(c, soort, f, draai) {
  c.globalAlpha *= 1 - f; c.rotate(draai);
  if (soort === 'munt') { c.scale(.35 + .65 * Math.abs(Math.cos(f * 7)), 1); bol(c, 0, 0, .055, '#ffd35a'); c.strokeStyle = '#8a5f10'; c.lineWidth = .014; c.beginPath(); c.arc(0, 0, .036, 0, T); c.stroke(); }
  if (soort === 'ster' || soort === 'vonk') { const r = (soort === 'ster' ? .1 : .07) * (1 - f * .4); c.fillStyle = soort === 'ster' ? '#d8c4ff' : '#a4d4ff'; c.beginPath(); c.moveTo(0, -r); for (const [a, b] of [[r, 0], [0, r], [-r, 0], [0, -r]]) c.quadraticCurveTo(0, 0, a, b); c.fill(); }
  if (soort === 'druppel') { c.scale(1 + f * .3, 1); bol(c, 0, 0, .042, '#b81824'); bol(c, .07, .03, .018, '#b81824'); }
  if (soort === 'blad') { c.fillStyle = '#9ccc54'; c.beginPath(); c.moveTo(-.09, 0); c.quadraticCurveTo(0, -.07, .09, 0); c.quadraticCurveTo(0, .07, -.09, 0); c.fill(); c.strokeStyle = '#486a20'; c.lineWidth = .01; c.beginPath(); c.moveTo(-.09, 0); c.lineTo(.09, 0); c.stroke(); }
  if (soort === 'lint') { c.strokeStyle = '#ff8ca4'; c.lineWidth = .024; c.beginPath(); c.moveTo(-.12, 0); c.bezierCurveTo(-.05, -.09, .05, .09, .12, 0); c.stroke(); }
  if (soort === 'stap') { c.fillStyle = '#e0c08c'; c.beginPath(); c.ellipse(.03, 0, .06, .032, 0, 0, T); c.fill(); bol(c, -.06, 0, .026, '#e0c08c'); }
  if (soort === 'draad') { c.strokeStyle = '#a4e4dc'; c.lineWidth = .012; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(0, 0); c.lineTo(Math.cos(i * 1.047) * .11, Math.sin(i * 1.047) * .11); } c.moveTo(.07, 0); c.arc(0, 0, .07, 0, T); c.stroke(); }
  if (soort === 'geest') { c.globalAlpha *= .55; c.fillStyle = '#a4fff0'; c.beginPath(); c.arc(0, 0, .11 + f * .08, 0, T); c.fill(); }
}
