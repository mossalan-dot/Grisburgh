// **Wat een verse campagne aan oproepbare wezens meekrijgt.**
//
// Een nieuwe DM begon met een leeg bestiarium, en daarmee met een
// oproepvenster dat van elk wezen zei "statblok onbekend". Terwijl precies die
// groep af te leiden is uit wat de app al meelevert: `metgezellen.json` zegt
// wélke spreuk of feature wie neerzet, `srd-monsters.json` draagt de dertig
// die onder CC BY 4.0 vallen, en `oproep-wezens.json` de negentien die nergens
// anders staan (de spirits, de companions, Deinonychus).
//
// Dit stond in `scripts/oproepbaren-naar-bestiarium.js` en moest met de hand
// gedraaid worden. Nu staat de afleiding hier en gebruiken allebei hem — het
// aanmaken van een campagne en dat script — zodat er één definitie is.
const fs   = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'bronnen');
const norm = (s) => String(s || '').trim().toLowerCase();

const lees = (naam) => {
  try { return JSON.parse(fs.readFileSync(path.join(DIR, naam), 'utf8')); }
  catch { return null; }
};

// **Een metgezel zónder gedaantes ís zelf het wezen**; één mét gedaantes
// levert er een per gedaante op. Behalve bij een *variant*: een Familiar wordt
// een Bat of een Cat (eigen wezens, eigen statblok), maar een spirit blijft
// hetzelfde wezen — Air, Land en Water veranderen één regel in zíjn statblok.
// Een kaart "Air" zou een wezen beloven dat niet bestaat.
function _oproepbaar() {
  const mg = lees('metgezellen.json')?.metgezellen || [];
  const uit = new Map();
  const zet = (naam, m) => {
    const sleutel = norm(naam);
    if (!sleutel) return;
    const rij = uit.get(sleutel) || { naam: String(naam).trim(), bronnen: [] };
    const bron = { soort: m.soort || 'spreuk', geeft: m.geeft || m.naam, boek: m.boek || '' };
    if (!rij.bronnen.some(b => b.soort === bron.soort && b.geeft === bron.geeft)) rij.bronnen.push(bron);
    uit.set(sleutel, rij);
  };
  for (const m of mg) {
    const vormen = m.vormSoort === 'variant' ? [] : (m.vormen || []);
    if (!vormen.length) { zet(m.naam, m); continue; }
    for (const v of vormen) zet(typeof v === 'string' ? v : (v.naam || v.name), m);
  }
  return uit;
}

// De wezens zoals ze in `monsters.json` horen te staan.
//
// `idVoorvoegsel` maakt de ids uniek per aanroep; `bestaand` is wat er al in de
// campagne staat, want dit vult aan en overschrijft nooit.
function oproepbareWezens({ bestaand = [] } = {}) {
  const srd = (() => { const d = lees('srd-monsters.json'); return (Array.isArray(d) ? d : d?.monsters) || []; })();
  const srdIndex = new Map(srd.map(m => [norm(m.name || m.naam), m]));
  const opr = new Map((lees('oproep-wezens.json')?.wezens || []).map(m => [norm(m.name), m]));
  const al = new Map((bestaand || []).map(m => [norm(m.name), m]));

  const uit = [];
  let volgnr = Date.now();
  for (const [sleutel, rij] of _oproepbaar()) {
    if (al.has(sleutel)) continue;                 // wat er al staat blijft staan
    const entry = { id: `mon_oproep_${(volgnr++).toString(36)}`, name: rij.naam, oproep: rij.bronnen };
    const srdW = srdIndex.get(sleutel);
    const oprW = opr.get(sleutel);
    if (srdW) {
      entry.statblock = { ...(srdW.statblock || srdW) };
      delete entry.statblock.name; delete entry.statblock.naam;
      if (srdW.maxHp) entry.maxHp = srdW.maxHp;
      if (srdW.roddel) entry.roddel = srdW.roddel;
    } else if (oprW) {
      // Zijn cijfers mogen mee, zijn traits en actions niet: die staan in de
      // boeken. De reden staat op de kaart, anders zoekt de DM waarom hij
      // half leeg is.
      entry.statblock = { ...oprW.statblock };
      if (oprW.maxHp) entry.maxHp = oprW.maxHp;
      entry.description = `Zijn cijfers staan erbij; zijn traits en actions staan in ${rij.bronnen[0]?.boek || 'het boek'} en mogen hier niet meegeleverd worden.`;
    } else {
      entry.statblock = {};
      entry.description = `Zijn statblok staat in ${rij.bronnen[0]?.boek || 'het boek'} en mag hier niet meegeleverd worden. Vul het hier in.`;
    }
    uit.push(entry);
  }
  return uit;
}

module.exports = { oproepbareWezens };
