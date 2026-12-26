// ════════════════════════════════════════════════════════════════════════════
//  HET LIEDBOEK: Bardic Inspiration als muziek
// ════════════════════════════════════════════════════════════════════════════
// Elke class heeft een eigen lied, met een eigen toonladder: een Fighter krijgt
// trompetgeschal, een Rogue sluipt. Twee Fighters delen dus een melodie, maar
// niet waar je hem speelt: de vingerzetting volgt uit de naam. Alles is bij elke
// uitvoering hetzelfde, want na twee avonden herkent de tafel het. De server
// maakt het, zodat de Bard en het tafelscherm precies dezelfde noten spelen. Een
// Bard kan een ander lied kiezen of er zelf een schrijven.
//
// Een noot is `[snaar, tel, plek]`: welke snaar (0 is de laagste, 7 de hoogste),
// hoeveel tellen hij klinkt, en waar je hem raakt (0 boven, 2 onder; weggelaten
// is boven). Net als op een echte luit klinkt een snaar hoger naarmate je hem
// korter maakt: een plek lager is `STAP` treden omhoog. Dezelfde toon ligt dus op
// meer dan één snaar. Snaar en plek samen geven de trede op de ladder (`graad`),
// en de ladder zegt hoeveel halve tonen dat is. `ms` is hoe lang een tel duurt.
const SNAREN = 8, PLEKKEN = 3, STAP = 2, GRADEN = SNAREN + STAP * (PLEKKEN - 1), MIN = 3, MAX = 16;
/** Eén octaaf, doorgetrokken over alle treden. */
const ladder = (...cel) => Array.from({ length: GRADEN }, (_, i) => cel[i % cel.length] + 12 * Math.floor(i / cel.length));
const graad = ([snaar, , plek = 0]) => snaar + STAP * plek;
const SFEREN = {
  heldhaftig: { label: 'Heldhaftig', titel: (n) => `De mars van ${n}`,       ladder: ladder(0, 2, 4, 5, 7, 9, 11), ms: 205 },
  vrolijk:    { label: 'Vrolijk',    titel: (n) => `Het drinklied van ${n}`, ladder: ladder(0, 2, 4, 7, 9),        ms: 165 },
  dromerig:   { label: 'Dromerig',   titel: (n) => `De ballade van ${n}`,    ladder: ladder(0, 2, 5, 7, 9),        ms: 250 },
  duister:    { label: 'Duister',    titel: (n) => `De klaagzang van ${n}`,  ladder: ladder(0, 2, 3, 5, 7, 8, 10), ms: 255 },
};
// `wijs`: per noot de trede, en achter de punt de tellen.
const KLASSELIED = {
  Artificer:      { titel: (n) => `Het uurwerk van ${n}`,      ms: 155, ladder: ladder(0, 2, 4, 5, 7, 9, 11), wijs: '0.1 4.1 2.1 4.1 1.1 5.1 3.1 5.1 2.1 6.1 4.1 7.3' },
  Barbarian:      { titel: (n) => `De strijdkreet van ${n}`,   ms: 200, ladder: ladder(0, 3, 5, 7, 10),       wijs: '0.1 0.1 3.2 0.1 0.1 4.2 3.1 2.1 1.1 0.3' },
  Bard:           { titel: (n) => `De reidans van ${n}`,       ms: 170, ladder: ladder(0, 2, 4, 5, 7, 9, 11), wijs: '4.1 5.1 4.1 2.2 4.1 7.2 8.1 7.1 5.1 4.1 7.3' },
  'Blood Hunter': { titel: (n) => `De bloedjacht van ${n}`,    ms: 220, ladder: ladder(0, 2, 3, 6, 7, 8, 11), wijs: '4.2 5.1 4.1 3.1 2.2 4.1 2.1 1.1 0.3' },
  Cleric:         { titel: (n) => `De lofzang van ${n}`,       ms: 260, ladder: ladder(0, 2, 4, 5, 7, 9, 11), wijs: '4.2 4.1 5.2 4.1 3.1 2.1 3.1 1.1 0.3' },
  Druid:          { titel: (n) => `Het woudlied van ${n}`,     ms: 235, ladder: ladder(0, 2, 3, 5, 7, 9, 10), wijs: '0.1 2.1 4.2 3.1 4.1 6.2 5.1 4.1 2.1 0.3' },
  Fighter:        { titel: (n) => `De wapenmars van ${n}`,     ms: 200, ladder: ladder(0, 2, 4, 5, 7, 9, 11), wijs: '0.1 0.1 2.1 4.2 2.1 4.1 7.2 4.1 9.1 7.3' },
  Monk:           { titel: (n) => `De stilte van ${n}`,        ms: 285, ladder: ladder(0, 2, 3, 7, 8),        wijs: '5.2 7.1 5.1 4.2 3.1 2.2 1.1 0.3' },
  Paladin:        { titel: (n) => `De eed van ${n}`,           ms: 235, ladder: ladder(0, 2, 4, 5, 7, 9, 11), wijs: '0.2 4.2 5.1 4.1 3.1 4.1 7.2 6.1 8.1 7.3' },
  Ranger:         { titel: (n) => `Het spoor van ${n}`,        ms: 195, ladder: ladder(0, 2, 4, 5, 7, 9, 10), wijs: '4.1 7.2 6.1 4.1 5.2 4.1 2.1 1.1 2.1 0.3' },
  Rogue:          { titel: (n) => `De sluipgang van ${n}`,     ms: 180, ladder: ladder(0, 2, 3, 5, 7, 8, 11), wijs: '0.1 1.1 2.1 0.2 4.1 5.1 4.2 6.1 7.1 4.1 7.3' },
  Sorcerer:       { titel: (n) => `De storm van ${n}`,         ms: 160, ladder: ladder(0, 2, 4, 6, 8, 10),    wijs: '0.1 1.1 2.1 3.1 4.1 5.1 8.2 5.1 7.1 9.1 11.1 8.1 6.3' },
  Warlock:        { titel: (n) => `De fluistering van ${n}`,   ms: 250, ladder: ladder(0, 1, 4, 5, 7, 8, 10), wijs: '0.2 1.1 2.2 1.1 0.1 3.1 2.1 1.2 0.3' },
  Wizard:         { titel: (n) => `De formule van ${n}`,       ms: 220, ladder: ladder(0, 2, 4, 6, 7, 9, 11), wijs: '0.1 4.1 3.1 4.2 8.1 7.1 6.1 4.1 3.1 7.3' },
};
const RITMES = [[2, 1, 1, 2, 1, 1, 2, 3], [1, 1, 2, 1, 1, 2, 2, 3], [2, 1, 2, 2, 1, 2, 1, 3], [1, 1, 2, 1, 1, 2, 1, 3]];
const INSTRUMENTEN = ['lute', 'lyre', 'panflute', 'bells'];

/** Toeval dat bij dezelfde tekst altijd hetzelfde uitvalt. */
function _reeks(tekst) {
  let h = 2166136261; for (const c of String(tekst)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Kies bij elke trede een snaar en een plek: dichtbij, maar liever niet steeds op dezelfde hoogte. */
function _grijp(wijs, zaad) {
  const r = _reeks(zaad), uit = []; let s = 3, hoogte = [];
  for (const [g, tel] of wijs) {
    let best = null;
    for (let p = 0; p < PLEKKEN; p++) {
      const snaar = g - STAP * p; if (snaar < 0 || snaar >= SNAREN) continue;
      const prijs = Math.abs(snaar - s) * .5 + hoogte.filter(h => h === p).length * 1.7 + r() * 3;
      if (!best || prijs < best.prijs) best = { prijs, snaar, p };
    }
    s = best.snaar; hoogte = [best.p, hoogte[0]]; uit.push([best.snaar, tel, best.p]);
  }
  return uit;
}
/** Een motief van drie noten, hetzelfde motief een stap verderop, en dan naar huis. */
function maak(naam, nr = 0) {
  const r = _reeks(`${naam}|${nr}`), uit = (l) => l[Math.floor(r() * l.length)], stappen = [-2, -1, 1, 2, 3];
  const a = uit(stappen), b = uit(stappen.filter(x => x !== -a)), schuif = uit([-2, -1, 1, 2]);
  const vorm = [0, a, a + b, schuif, schuif + a, schuif + a + b], laag = Math.min(...vorm), hoog = Math.max(...vorm);
  const begin = -laag + Math.floor(r() * Math.max(1, SNAREN - (hoog - laag)));
  const treden = vorm.map(v => Math.max(0, Math.min(SNAREN - 1, v + begin))), naarHuis = treden[5] < 4 ? 0 : 7;
  treden.push(naarHuis ? uit([5, 6]) : uit([1, 2]), naarHuis);
  const ritme = uit(RITMES);
  return treden.map((t, i) => [t, ritme[i]]);
}
const klasseVan = (klasse) => { const k = String(klasse || '').trim().toLowerCase(); return Object.keys(KLASSELIED).find(x => x.toLowerCase() === k) || ''; };
/**
 * Het lied van één personage. `eigen` is wat de Bard erover bewaarde: `{ sfeer?, nr?, noten? }`.
 * Een sfeer zet dezelfde melodie in een andere toonladder, een nr maakt een andere melodie.
 * Een class die we niet kennen heeft geen eigen lied; dan maken we er een uit de naam.
 */
function lied(naam, klasse, eigen = {}) {
  const k = klasseVan(klasse), sfeer = Object.hasOwn(SFEREN, eigen.sfeer || '') ? eigen.sfeer : k ? '' : 'vrolijk', s = SFEREN[sfeer] || KLASSELIED[k];
  const zelf = schoon(eigen.noten), nr = eigen.nr || 0;
  const wijs = k && !nr ? KLASSELIED[k].wijs.split(' ').map(n => n.split('.').map(Number)) : maak(naam, nr);
  return { titel: s.titel(String(naam || 'Iemand').trim().split(/\s+/)[0]), klasse: k, sfeer, ladder: s.ladder, ms: s.ms, nr, zelf: !!zelf, noten: zelf || _grijp(wijs, `${naam}|${nr}`) };
}
/** Zelfgeschreven noten, of null als het geen lied is. */
function schoon(noten) {
  if (!Array.isArray(noten) || noten.length < MIN || noten.length > MAX) return null;
  const goed = noten.every(n => Array.isArray(n) && Number.isInteger(n[0]) && n[0] >= 0 && n[0] < SNAREN && [1, 2, 3].includes(n[1])
    && (n[2] === undefined || (Number.isInteger(n[2]) && n[2] >= 0 && n[2] < PLEKKEN)));
  return goed ? noten.map(([t, d, p = 0]) => [t, d, p]) : null;
}
module.exports = { SFEREN, KLASSELIED, INSTRUMENTEN, SNAREN, PLEKKEN, GRADEN, MIN, MAX, graad, lied, maak, schoon, klasseVan };
