// De inktrol van de Monk: welke techniek welke SRD-tekst heeft, en de namen die
// de speler er zelf aan geeft. Wat iets kost en rolt staat in klassekrachten.js.
//
// De teksten komen uit SRD 5.2 (CC BY 4.0). Drie technieken delen daar één
// feature ("Monk's Focus"), dus we halen de alinea eruit die met hun naam begint.
const SRD = require('../bronnen/srd-features.json');

const schoon = (s) => String(s || '').replace(/([a-z])- ([a-z])/g, '$1$2').replace(/\s+/g, ' ').trim();
// Houdt een regel midden in een zin op, dan was dat het eind van een bladzijde en geen alinea.
const alineas = (naam) => String(SRD[`Monk|${naam}`] || '').split('\n').reduce((uit, r) => { if (uit.length && !/[.:!?]$/.test(uit[uit.length - 1])) uit[uit.length - 1] += ` ${r.trim()}`; else if (r.trim()) uit.push(r.trim()); return uit; }, []).map(schoon);
const over = (naam, kop) => { const a = alineas(naam).find(x => x.startsWith(`${kop}.`)); return a ? a.slice(kop.length + 1).trim() : ''; };
const focus = (kop) => (lvl) => (lvl >= 10 ? [over("Monk's Focus", kop), over('Heightened Focus', kop)] : [over("Monk's Focus", kop)]);
const TEKST = {
  // Vanaf level 10 vervangt de nieuwe Flurry de oude; de andere twee krijgen er iets bij.
  flurry: (lvl) => [over(lvl >= 10 ? 'Heightened Focus' : "Monk's Focus", 'Flurry of Blows')],
  patient: focus('Patient Defense'), step: focus('Step of the Wind'),
  stun: () => alineas('Stunning Strike'), metabolism: () => alineas('Uncanny Metabolism'),
  deflect: (lvl) => [alineas('Deflect Attacks')[0], ...(lvl >= 13 ? alineas('Deflect Energy') : [])],
  redirect: () => [alineas('Deflect Attacks')[1]],
  survivor: () => [alineas('Disciplined Survivor')[1]], superior: () => alineas('Superior Defense'),
};
const tekst = (id, lvl) => (TEKST[id] ? TEKST[id](lvl).filter(Boolean) : []);

const LANG = 40;
/** Een eigen naam voor een techniek: één regel, niet te lang. Leeg is geen naam. */
const naam = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, LANG);

module.exports = { tekst, naam, TEKST, LANG };
