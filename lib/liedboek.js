// ════════════════════════════════════════════════════════════════════════════
//  HET LIEDBOEK: Bardic Inspiration als muziek
// ════════════════════════════════════════════════════════════════════════════
// Elk partylid heeft een eigen lied. Het volgt uit zijn naam en een sfeer, dus
// het is bij elke uitvoering hetzelfde: na twee avonden herkent de tafel het.
// De server maakt het, want de Bard en het tafelscherm moeten precies dezelfde
// noten spelen. Een Bard mag er ook zelf een schrijven.
//
// Een noot is `[trede, tel]`: de hoeveelste snaar (0 is de laagste, 7 de
// hoogste), en hoeveel tellen hij klinkt. De sfeer bepaalt welke toon bij welke
// snaar hoort (`ladder`, in halve tonen) en hoe lang een tel duurt (`ms`).
const SNAREN = 8, MIN = 3, MAX = 16;
const SFEREN = {
  heldhaftig: { label: 'Heldhaftig', titel: (n) => `De mars van ${n}`,       ladder: [0, 2, 4, 5, 7, 9, 11, 12],  ms: 205, ritmes: [[2, 1, 1, 2, 1, 1, 2, 3], [1, 1, 2, 1, 1, 2, 2, 3]] },
  vrolijk:    { label: 'Vrolijk',    titel: (n) => `Het drinklied van ${n}`, ladder: [0, 2, 4, 7, 9, 12, 14, 16], ms: 165, ritmes: [[2, 1, 2, 2, 1, 2, 1, 3], [1, 1, 2, 1, 1, 2, 1, 3]] },
  dromerig:   { label: 'Dromerig',   titel: (n) => `De ballade van ${n}`,    ladder: [0, 2, 5, 7, 9, 12, 14, 17], ms: 250, ritmes: [[2, 1, 1, 2, 1, 1, 1, 3], [3, 1, 1, 2, 1, 1, 1, 3]] },
  duister:    { label: 'Duister',    titel: (n) => `De klaagzang van ${n}`,  ladder: [0, 2, 3, 5, 7, 8, 10, 12],  ms: 255, ritmes: [[2, 1, 1, 2, 1, 1, 1, 3], [1, 1, 2, 1, 1, 2, 1, 3]] },
};
const SFEER_BIJ = { barbarian: 'heldhaftig', fighter: 'heldhaftig', paladin: 'heldhaftig', cleric: 'heldhaftig', warlock: 'duister', rogue: 'duister', 'blood hunter': 'duister', druid: 'dromerig', ranger: 'dromerig', monk: 'dromerig', wizard: 'dromerig' };
const INSTRUMENTEN = ['lute', 'lyre', 'panflute', 'bells'];

/** Toeval dat bij dezelfde tekst altijd hetzelfde uitvalt. */
function _reeks(tekst) {
  let h = 2166136261; for (const c of String(tekst)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Een motief van drie noten, hetzelfde motief een stap verderop, en dan naar huis. */
function maak(naam, sfeer, nr = 0) {
  const r = _reeks(`${naam}|${sfeer}|${nr}`), uit = (l) => l[Math.floor(r() * l.length)], stappen = [-2, -1, 1, 2, 3];
  const a = uit(stappen), b = uit(stappen.filter(x => x !== -a)), schuif = uit([-2, -1, 1, 2]);
  const vorm = [0, a, a + b, schuif, schuif + a, schuif + a + b], laag = Math.min(...vorm), hoog = Math.max(...vorm);
  const begin = -laag + Math.floor(r() * Math.max(1, SNAREN - (hoog - laag)));
  const treden = vorm.map(v => Math.max(0, Math.min(SNAREN - 1, v + begin))), naarHuis = treden[5] < 4 ? 0 : 7;
  treden.push(naarHuis ? uit([5, 6]) : uit([1, 2]), naarHuis);
  const ritme = uit(SFEREN[sfeer].ritmes);
  return treden.map((t, i) => [t, ritme[i]]);
}
const sfeerVoor = (klasse) => SFEER_BIJ[String(klasse || '').toLowerCase()] || 'vrolijk';
/** Het lied van één personage. `eigen` is wat de Bard erover bewaarde: `{ sfeer?, nr?, noten? }`. */
function lied(naam, klasse, eigen = {}) {
  const sfeer = SFEREN[eigen.sfeer] ? eigen.sfeer : sfeerVoor(klasse), s = SFEREN[sfeer], zelf = schoon(eigen.noten);
  return { titel: s.titel(String(naam || 'Iemand').trim().split(/\s+/)[0]), sfeer, ladder: s.ladder, ms: s.ms, nr: eigen.nr || 0, zelf: !!zelf, noten: zelf || maak(naam, sfeer, eigen.nr || 0) };
}
/** Zelfgeschreven noten, of null als het geen lied is. */
function schoon(noten) {
  if (!Array.isArray(noten) || noten.length < MIN || noten.length > MAX) return null;
  const goed = noten.every(n => Array.isArray(n) && Number.isInteger(n[0]) && n[0] >= 0 && n[0] < SNAREN && [1, 2, 3].includes(n[1]));
  return goed ? noten.map(([t, d]) => [t, d]) : null;
}
module.exports = { SFEREN, INSTRUMENTEN, SNAREN, MIN, MAX, lied, maak, schoon, sfeerVoor };
