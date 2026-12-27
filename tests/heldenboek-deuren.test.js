// **Twee dingen stonden achter de verkeerde deur, of achter geen deur.**
//
//  1. De keuzelijsten van een subclass — maneuvers, totems, Starry Forms —
//     stonden eerst onder *Feats & Epic Boons* en daarna onder *Classes*, als
//     een kaartje per optie. Ze zijn er nu helemaal uit, en dat is wat dit
//     blok nu vastlegt: ze hoorden nergens. *Armor Model* van een Armorer
//     laat je net zo kiezen tussen Dreadnaught, Guardian en Infiltrator en
//     had die kaartjes niet — het was dus geen regel maar een uitzondering,
//     en zo werd het ook gemeld. Wat je kunt kiezen staat in de tekst van de
//     feature en in het keuzelijstje waarmee je het gebruikt.
//  2. Het blok *Prerequisites & Benefits* stond achter
//     `soort === 'feat' || 'boon'`, dus een class feature of species trait
//     had nergens een plek om te zeggen wát hij oplevert — terwijl 130 van de
//     288 keuzeblokken in deze campagne juist aan een class hangen.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const rv = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

describe('Een optie van een feature krijgt geen kaartje onder de oude soort keuze', () => {
  const deuren = () => {
    const m = rv().match(/const _DEUREN = \[([\s\S]*?)\n\];/);
    assert.ok(m, '_DEUREN staat er niet');
    return Object.fromEntries([...m[1].matchAll(/id: '(\w+)',[\s\S]*?soorten: \[([^\]]*)\]/g)]
      .map(x => [x[1], x[2].split(',').map(s => s.trim().replace(/'/g, '')).filter(Boolean)]));
  };

  it('kent de soort `keuze` niet meer', () => {
    const d = deuren();
    // **`keuzeoptie` is iets anders dan het verworpen `keuze`**, en dat
    // verschil is de hele reden dat die eerste er wél mag staan (21 dec 2026):
    //
    //  · `keuze` maakte een kaartje van elke **optie van een feature die de
    //    app al heeft** — de vijf totems van Totem Spirit, de drie vormen van
    //    Armor Model. Die staan in de tekst van hun eigen feature, dus het
    //    kaartje was een tweede plek voor hetzelfde en het raster liep vol.
    //  · `keuzeoptie` is een lijst die **nergens** staat: Blood Curses, en
    //    straks Eldritch Invocations, Metamagic, Maneuvers. *Blood Maledict*
    //    zegt dat je een curse kiest zonder te zeggen welke er zijn, en dát
    //    gat vult dit. Ze staan in een eigen rij onder de features met de naam
    //    van de lijst erboven, niet ertussen.
    //
    // Wat deze toets bewaakt blijft dus overeind: géén kaartje per optie van
    // een bestaande feature.
    //
    // Sinds 27 dec 2026 mag zo'n lijst ook bij een subclass horen (Arcane
    // Shots, Maneuvers), op verzoek: lijsten waar je er een aantal uit leert.
    assert.deepEqual(d.class, ['class', 'subclass', 'keuzeoptie'],
      'de deur Classes kent een soort die hier niet besproken is');
    assert.deepEqual(d.feats, ['feat', 'boon']);
    for (const [id, soorten] of Object.entries(d)) {
      assert.ok(!soorten.includes('keuze'), `de soort keuze hangt nog aan de deur ${id}`);
    }
  });

  it('maakt ze ook niet meer aan', () => {
    const s = rv();
    assert.ok(!/soort: 'keuze'/.test(s), 'er wordt nog een kaartje per optie gemaakt');
    assert.ok(!/bron\/keuzelijsten/.test(s), 'de lijst wordt nog opgehaald');
    // En de soort hangt nergens meer als lege bak rond: hij is geen soort die
    // je zelf kunt aanmaken, dus een restant zou nooit meer gevuld worden.
    const vol = s.match(/const SOORT_VOLGORDE = \[([\s\S]*?)\];/);
    assert.ok(vol && !/'keuze'/.test(vol[1]), 'keuze staat nog in SOORT_VOLGORDE');
    const bak = s.match(/const _EIGEN_BAK = new Set\(\[([^\]]*)\]/);
    assert.ok(bak && !/'keuze'/.test(bak[1]), 'keuze staat nog in _EIGEN_BAK');
  });

  it('laat de route en de afleider niet als dode code staan', () => {
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    const kk  = fs.readFileSync(path.join(W, 'lib/klassekrachten.js'), 'utf8');
    assert.ok(!/router\.get\('\/bron\/keuzelijsten'/.test(api), 'de route heeft geen lezer meer');
    assert.ok(!/^function keuzelijsten\(\)/m.test(kk), 'de afleider heeft geen aanroeper meer');
    assert.ok(!/\bkeuzelijsten,/.test(kk), 'hij wordt nog geëxporteerd');
    // Maar de opties zelf blijven: dáár kies je er een.
    assert.match(kk, /opties: \['Bear', 'Eagle', 'Wolf'\]/, 'de opties van Rage of the Wilds zijn weg');
  });
});

describe('Benefits horen bij elke feature, eisen alleen bij een feat', () => {
  it('tekent het blok buiten het feat-blok', () => {
    assert.match(rv(), /\$\{!houder \? _featTabsHtml\(e, toonKoppeling\) : ''\}/,
      'het blok hangt nog aan "is dit een feat"');
    // Een houder — een hele class, een heel species — heeft geen benefits;
    // die hangen aan zijn regels.
    assert.match(rv(), /function _featTabsHtml\(e, metEisen = true\)/);
  });

  it('laat de eisen-tab weg waar hij niets betekent', () => {
    const s = rv();
    // Wanneer je een class feature krijgt staat in de tijdlijn; een tweede
    // plek om dat te zeggen loopt uit de pas.
    // Zonder eisen valt er niets meer te tonen: de Options zijn uit de editor,
    // dus dan is er geen uitklap meer.
    assert.match(s, /if \(!metEisen\) return '';/, 'een houder krijgt nog een lege uitklap');
    assert.match(s, /const kop = 'Prerequisites';/);
    assert.match(s, /const nEis = metEisen \? /,
      'de telling telt eisen mee die niet getoond worden');
  });

  // **Wat het kost geldt voor elke feature.** Rage kost een Bonus Action,
  // Second Wind ook, Deflect Attacks een Reaction. Die rij stond achter
  // dezelfde voorwaarde als *Soort feat* en viel dus weg bij een class
  // feature; zo werd het gemeld, net als bij het benefitblok ervoor.
  it('toont de actierij bij elke feature', () => {
    const s = rv();
    assert.match(s, /\$\{!houder \? _actieVelden\(e\) : ''\}/,
      'de actierij hangt nog aan "is dit een feat"');
    // Precies één aanroep, en dat is die ene. Een `[\s\S]{0,4000}` vanaf het
    // feat-blok reikt daar overheen en matcht altijd — dat liet de kanarie
    // zien, en een bewering die niet kán falen is erger dan geen bewering.
    // Eén definitie en één aanroep. Let op dat `function _actieVelden(e)`
    // dezelfde tekst bevat: tellen zonder dat onderscheid gaf er altijd twee.
    assert.equal((s.match(/function _actieVelden\(e\)/g) || []).length, 1);
    assert.equal((s.match(/\$\{!houder \? _actieVelden\(e\) : ''\}/g) || []).length, 1,
      'de rij wordt op meer dan één plek getekend, of nergens');
  });

  it('houdt Soort feat en Herhaalbaar wél bij de feats', () => {
    const s = rv();
    const m = s.match(/const toonKoppeling = [^\n]*\n/);
    assert.ok(m, 'toonKoppeling staat er niet');
    assert.match(s, /\$\{toonKoppeling \? `[\s\S]*?for="vd-categorie"/,
      'Soort feat staat nu bij elke feature');
    assert.match(s, /\$\{toonKoppeling \? `[\s\S]*?for="vd-herhaalbaar"/,
      'Herhaalbaar staat nu bij elke feature');
  });
});
