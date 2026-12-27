// De kleine lettertjes van de Warlock: een gunst van je patron vraag je op papier.
// Hoeveel er in te vullen valt, wat er op het contract staat, en of een handtekening
// een handtekening is. De regeltekst komt uit SRD 5.2 (CC BY 4.0).
const FEAT = require('../bronnen/srd-features.json');

/** Hoeveel plekken je moet invullen vóór de handtekening. Wat je midden in een beurt vraagt is korter. */
const STAPPEN = { luck: 2, steps: 2, clairvoyant: 2, tentakel: 2, contact: 4, wens: 5 };
const stappen = (id) => STAPPEN[id] || (id.startsWith('arcanum') ? 4 : 3);

const HOOGUIT = { strepen: 24, punten: 500, breed: 300, hoog: 100 };
/**
 * Een handtekening is een lijst strepen van hele getallen (x, y, x, y, …) in een vak van
 * 300 bij 100. Wat er niet in past wordt teruggezet op de rand; onzin geeft `null`.
 */
function hand(rauw) {
  if (!Array.isArray(rauw) || !rauw.length || rauw.length > HOOGUIT.strepen) return null;
  let tel = 0, lang = 0; const uit = [];
  for (const s of rauw) {
    if (!Array.isArray(s) || s.length < 4 || s.length % 2) return null;
    tel += s.length / 2; if (tel > HOOGUIT.punten) return null;
    const r = s.map((v, i) => Math.round(Math.max(0, Math.min(i % 2 ? HOOGUIT.hoog : HOOGUIT.breed, Number(v)))));
    if (r.some(v => !Number.isFinite(v))) return null;
    for (let i = 2; i < r.length; i += 2) lang += Math.hypot(r[i] - r[i - 2], r[i + 1] - r[i - 1]);
    uit.push(r);
  }
  return lang >= 40 ? uit : null;
}

const NAMEN = { cunning: ['Magical Cunning', 'Eldritch Master'], contact: ['Contact Patron'], luck: ["Dark One's Own Luck"], hurl: ['Hurl Through Hell'] };
/** De regeltekst bij een gunst, of niets als die buiten de SRD valt. */
function tekst(id, level) {
  return (id.startsWith('arcanum') ? ['Mystic Arcanum'] : NAMEN[id] || [])
    .filter(n => n !== 'Eldritch Master' || level >= 20).map(naam => ({ naam, tekst: FEAT[`Warlock|${naam}`] || '' })).filter(x => x.tekst);
}
/** Wat het scherm nodig heeft. */
const stand = (acties, leden, level, opslag) => ({ leden, hand: hand(opslag.hand), arcana: opslag.arcana || {},
  gunsten: acties.filter(a => a.contract).map(a => ({ id: a.id, stappen: stappen(a.id), tekst: tekst(a.id, level) })) });
module.exports = { STAPPEN, stappen, hand, tekst, stand };
