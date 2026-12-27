// De Bron van de Sorcerer: welke Metamagic je kent, en wat een optie met een
// bepaalde spreuk doet. Wat iets kost en afschrijft staat in klassekrachten.js.
//
// Past een optie niet bij een spreuk, dan is dat een opmerking en geen
// weigering: een tekst kan iets bedoelen wat wij er niet uit lezen.
const SRD = require('../bronnen/srd-metamagic.json');
const MAT = require('./materiaal');

// Waar het gebaar op het scherm naar luistert (`public/js/gebaren.js`).
const id = (naam) => String(naam).split(' ')[0].toLowerCase();
const OPTIES = SRD.map(o => ({ ...o, id: id(o.naam) }));
const optie = (naam) => OPTIES.find(o => o.naam === naam) || null;
/** Hoeveel opties je kent: 2, en op level 10 en 17 steeds twee erbij. */
const kent = (level) => (level >= 17 ? 6 : level >= 10 ? 4 : level >= 2 ? 2 : 0);

// Font of Magic: vanaf welk level je een slot van dat niveau kunt maken.
const SLOT_VANAF = { 1: 2, 2: 3, 3: 5, 4: 7, 5: 9 };
// Tussen deze zes wisselt Transmuted Spell.
const WISSEL = ['Acid', 'Cold', 'Fire', 'Lightning', 'Poison', 'Thunder'];
const SCHADE = [...WISSEL, 'Force', 'Necrotic', 'Psychic', 'Radiant', 'Bludgeoning', 'Piercing', 'Slashing'];

const plat = (x) => (Array.isArray(x) ? x.join('\n') : String(x || ''));
/** De eerste schadesoort van een spreuk, of leeg. */
function schade(sp) {
  const uit = (t) => SCHADE.find(s => new RegExp(`\\b${s}\\b`, 'i').test(t)) || '';
  return uit(plat(sp?.damage)) || uit((plat(sp?.desc).match(/\b\d+d\d+(?: \+ \d+)? (\w+) damage/i) || [])[1] || '');
}

const meerv = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function verder(range) {
  if (/^touch/i.test(range)) return '30 feet';
  const m = String(range).match(/^(\d+)[ -](feet|foot|ft\.?|miles?)\b/i);
  if (!m || Number(m[1]) < 1) return null;
  return /mile/i.test(m[2]) ? meerv(m[1] * 2, 'mile') : m[1] >= 5 ? `${m[1] * 2} feet` : null;
}
function langer(duur) {
  const m = String(duur).match(/(\d+)\s*(minute|hour|day)/i);
  if (!m) return null;
  const min = Number(m[1]) * { minute: 1, hour: 60, day: 1440 }[m[2].toLowerCase()], uit = Math.min(1440, min * 2);
  // Langer dan een etmaal wordt het niet, dus dan levert het niets op.
  if (uit <= min) return null;
  return uit % 60 ? meerv(uit, 'minute') : meerv(uit / 60, 'hour');
}

/** Wat doet deze optie met deze spreuk? `van` en `naar` als er iets verandert. */
function gevolg(naam, sp, cha = 1) {
  const tekst = plat(sp.desc), n = Math.max(1, cha), save = /saving throw/i.test(tekst), nee = (waarom) => ({ past: false, waarom });
  const wezens = n === 1 ? '1 wezen slaagt' : `${n} wezens slagen`;
  switch (id(naam)) {
    case 'careful': return save ? { past: true, naar: `Tot ${wezens} vanzelf` } : nee('Vraagt een spreuk met een saving throw');
    case 'heightened': return save ? { past: true, naar: 'Eén doelwit heeft Disadvantage op de save' } : nee('Vraagt een spreuk met een saving throw');
    case 'distant': { const v = verder(sp.range || ''); return v ? { past: true, van: sp.range, naar: v } : nee('Vraagt een range van 5 feet of meer, of Touch'); }
    case 'empowered': return /\dd\d/.test(plat(sp.damage)) || /\dd\d+[^.]{0,40}damage/i.test(tekst) ? { past: true, naar: `Rol tot ${n === 1 ? '1 damage die' : `${n} damage dice`} opnieuw` } : nee('Vraagt een spreuk die damage rolt');
    case 'extended': { const l = langer(sp.duration || ''); return l ? { past: true, van: String(sp.duration).replace(/^concentration,?\s*/i, '').replace(/^up to /i, ''), naar: l } : nee('Vraagt een duration van 1 minuut tot 12 uur'); }
    case 'quickened': return /^(1 )?action\b/i.test(sp.casting_time || '') ? { past: true, van: 'Action', naar: 'Bonus Action' } : nee('Vraagt een casting time van een Action');
    case 'seeking': return /spell attack/i.test(tekst) ? { past: true, naar: 'Rol de gemiste d20 opnieuw' } : nee('Vraagt een spreuk met een spell attack');
    case 'subtle': { const m = MAT.materiaalUit(sp.components, sp.material); return { past: true, van: plat(sp.components).replace(/\n/g, ', ') || null, naar: m && (m.waardeCl || m.verbruikt) ? 'Alleen het Material' : 'Geen components' }; }
    case 'transmuted': { const s = schade(sp); return WISSEL.includes(s) ? { past: true, van: s } : nee(`Vraagt ${WISSEL.slice(0, -1).join(', ')} of ${WISSEL.at(-1)} damage`); }
    case 'twinned': return /(?:target|affect|choose)[^.]{0,40}\b(?:one|an) additional (?:\w+ )?(?:creature|beast|humanoid)/i.test(`${plat(sp.higher_level)} ${tekst}`) ? { past: true, van: `Level ${sp.level}`, naar: `Level ${Number(sp.level) + 1}, dus een extra doelwit` } : nee('Vraagt een spreuk die op een hoger level een extra wezen kiest');
    default: return nee('');
  }
}

module.exports = { OPTIES, optie, kent, gevolg, schade, SLOT_VANAF, WISSEL };
