// **Twee dingen stonden achter de verkeerde deur, of achter geen deur.**
//
//  1. De keuzelijsten van een subclass — maneuvers, totems, Starry Forms —
//     stonden onder *Feats & Epic Boons*, met het argument dat het dezelfde
//     vraag is: wat kan ik kiezen. Maar een Battle Master-maneuver is geen
//     feat; hij hoort bij de Fighter. Zo werd het ook gemeld.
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

describe('Een keuzelijst van een subclass hoort bij zijn class', () => {
  const deuren = () => {
    const m = rv().match(/const _DEUREN = \[([\s\S]*?)\n\];/);
    assert.ok(m, '_DEUREN staat er niet');
    return Object.fromEntries([...m[1].matchAll(/id: '(\w+)',[\s\S]*?soorten: \[([^\]]*)\]/g)]
      .map(x => [x[1], x[2].split(',').map(s => s.trim().replace(/'/g, ''))]));
  };

  it('staat achter Classes en niet achter Feats', () => {
    const d = deuren();
    assert.ok(d.class.includes('keuze'), 'de keuzelijsten staan niet bij Classes');
    assert.ok(!d.feats.includes('keuze'), 'ze staan nog bij Feats & Epic Boons');
    // En de rest van die deuren blijft zoals hij was.
    assert.deepEqual(d.feats, ['feat', 'boon']);
    assert.deepEqual(d.class, ['class', 'subclass', 'keuze']);
  });

  it('draagt zijn class in het veld waarop de band groepeert', () => {
    // Stond op 'Keuzes' — een verzamelbak die alleen bestond zolang ze achter
    // de verkeerde deur zaten. Nu valt een maneuver onder Fighter.
    assert.match(rv(), /soort: 'keuze', bron: klasse, sub: l\.subclass/,
      'de kaartjes vallen onder een verzamelbak in plaats van onder hun class');
    assert.ok(!/bron: 'Keuzes'/.test(rv()), 'de oude bak staat er nog');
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
    assert.match(s, /const kop = metEisen \? 'Prerequisites &amp; Benefits' : 'Benefits';/);
    assert.match(s, /\$\{metEisen \? `<div class="dm-subtab-nav">/,
      'de tabbalk staat er ook zonder eisen');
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
