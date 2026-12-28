// Wat een speler in een gevecht doet, om het later terug te lezen in het gevechtsverslag.
//
// Een daad is een keuze, geen uitkomst: "Longsword", "Fireball", "Second Wind". Of het raak was
// weet alleen de tafel. Gooide iemand in de app, dan staat het getal erbij voor het log van de DM;
// opgeteld wordt er niets, want de helft van de tafel gooit met echte stenen.
//
// Een attack roll en de damage erna horen bij elkaar en zijn samen één daad.
const VAKKEN = ['actie', 'bonus', 'reactie', 'vrij'];
const SOORTEN = ['attack', 'spell', 'feature', 'standaard', 'kracht', 'voorwerp', 'inspiratie'];
// Wat de speler zelf meldt, en dus ook weer weg mag halen. De andere kosten echt iets (een charge, een use).
const EIGEN = ['attack', 'spell', 'feature', 'standaard'];
const MAX = 400;

const getal = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) && n >= -20 && n <= 999 ? n : null; };

/** Een melding van een speler: alleen wat we kennen, en niets langer dan nodig. */
function schoon(b) {
  const naam = String(b?.naam ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!naam || !EIGEN.includes(b.soort)) return null;
  return { soort: b.soort, naam, vak: VAKKEN.includes(b.vak) ? b.vak : 'actie', deel: b.deel === 'damage' ? 'damage' : b.deel === 'raak' ? 'raak' : null,
    worp: getal(b.worp), type: String(b.type ?? '').replace(/[^a-z ]/gi, '').trim().slice(0, 20), level: Math.min(9, Math.max(0, getal(b.level) || 0)), nat: b.nat === 20 || b.nat === 1 ? b.nat : null };
}

const groepVan = (c) => (c.type === 'monster' ? `monster ${c.initiative}` : c.type === 'player' || c.type === 'summon' ? `speler ${c.initiative}` : `los ${c.id}`);
/** De hoeveelste beurt van jou dit is of was (0: je bent nog niet geweest), of null als je niet meevecht. Dezelfde regel als beurtStand() in public/js/beurt-regels.js. */
function beurtNr(combat, characterId) {
  const cs = combat?.active ? combat.combatants || [] : [], ik = cs.find(c => c.entityId === characterId);
  if (!characterId || !ik) return null;
  const nu = Math.min(Math.max(0, combat.currentTurn || 0), cs.length - 1), eerste = cs.findIndex(c => groepVan(c) === groepVan(ik));
  return (combat.round || 1) - (groepVan(cs[nu]) !== groepVan(ik) && eerste > nu ? 1 : 0);
}

/** Schrijft een daad bij. Geeft `{ daad, regel }`, of null als dit personage niet meevecht. `regel` is er voor het log van de DM. */
function voeg(combat, characterId, d) {
  const nr = beurtNr(combat, characterId); if (nr == null) return null;   // 0 mag: dat is vóór je eerste beurt
  const lijst = Array.isArray(combat.daden) ? combat.daden : (combat.daden = []), wie = combat.combatants.find(c => c.entityId === characterId).name;
  const worp = d.worp == null ? '' : d.deel === 'damage' ? `, ${d.worp}${d.type ? ` ${d.type}` : ''} damage` : d.nat ? `, Natural ${d.nat}` : `, attack roll ${d.worp}`;
  if (d.soort === 'attack' && d.deel === 'damage') {
    const vorige = lijst.filter(x => x.wie === characterId && x.nr === nr && x.soort === 'attack').pop();
    if (vorige && vorige.naam === d.naam && vorige.damage == null) { vorige.damage = d.worp ?? 0; return { daad: vorige, regel: `${wie}: ${d.naam}${worp}` }; }
  }
  const daad = { id: `d_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, wie: characterId, ronde: combat.round || 1, nr, vak: d.vak, soort: d.soort, naam: d.naam };
  if (d.level) daad.level = d.level;
  if (d.soort === 'attack') { daad.raak = d.deel === 'raak' ? d.worp : null; daad.damage = d.deel === 'damage' ? d.worp ?? 0 : null; }
  lijst.push(daad);
  if (lijst.length > MAX) lijst.splice(0, lijst.length - MAX);
  return { daad, regel: `${wie}: ${d.naam}${d.level ? ` (level ${d.level})` : ''}${worp}` };
}

/** Haalt een eigen melding weg, met zijn regels in het log. False als dat niet mag of hij er niet is. */
function haalWeg(combat, characterId, id) {
  const d = (combat.daden || []).find(x => x.id === id && x.wie === characterId);
  if (!d || !EIGEN.includes(d.soort)) return false;
  combat.daden = combat.daden.filter(x => x !== d);
  combat.log = (combat.log || []).filter(r => r.daad !== id);
  return true;
}

/** Voor het verslag: per speler wat hij deed, en hoe vaak. Op volgorde van voor het eerst. */
function verslag(combat) {
  const uit = [];
  for (const c of (combat?.combatants || []).filter(x => x.type === 'player' && x.entityId)) {
    const keer = new Map();
    for (const d of (combat.daden || []).filter(x => x.wie === c.entityId)) {
      const k = `${d.soort}|${d.naam}`; if (!keer.has(k)) keer.set(k, { naam: d.naam, soort: d.soort, n: 0 }); keer.get(k).n++;
    }
    if (keer.size) uit.push({ id: c.entityId, naam: c.name, keer: [...keer.values()] });
  }
  return uit;
}
module.exports = { schoon, beurtNr, voeg, haalWeg, verslag, VAKKEN, SOORTEN, EIGEN };
