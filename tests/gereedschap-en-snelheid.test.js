// **Vier gaten die bij het nalopen van de feat-kaartjes bovenkwamen.**
//
//  1. Een Tool-option kon niet zeggen wélk soort gereedschap ("one type of
//     Artisan's Tools of your choice" — 43 teksten noemen die groep).
//  2. *Een eigen lijst* was een tekstveld met komma's, tegen de afspraak in
//     dat alles bij het instellen vindbaar hoort te zijn.
//  3. Een Ability Score-**option** had geen maximum, een benefit wél — terwijl
//     het in dezelfde zin staat ("to a maximum of 20").
//  4. Een extra snelheid kon alleen een getal zijn, terwijl 15 van de 32
//     teksten "equal to your Speed" zeggen en 3 "twice your Speed".
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Gereedschap komt in soorten', () => {
  const bron = JSON.parse(lees('bronnen/gereedschap.json'));

  it('kent de drie groepen met hun leden', () => {
    const per = Object.fromEntries(bron.groepen.map(g => [g.naam, g.leden]));
    // De PHB-tabellen: 17 ambachten, 4 spellen, 10 instrumenten.
    assert.equal(per["Artisan's Tools"]?.length, 17);
    assert.equal(per['Gaming Set']?.length, 4);
    assert.equal(per['Musical Instrument']?.length, 10);
    assert.ok(per["Artisan's Tools"].includes("Smith's Tools"));
    assert.ok(per['Musical Instrument'].includes('Lute'));
  });

  it('houdt de prijsdubbels en de losse kits eruit', () => {
    for (const g of bron.groepen) for (const l of g.leden) {
      assert.ok(!/\(\d+\s*GP\)/i.test(l), `${l} draagt nog zijn prijs`);
      // Een lid staat kaal in de bron ("Lute") én met zijn groep ervoor
      // ("Musical Instrument, Lute"). Beide vormen samenvouwen is het punt.
      assert.ok(!/^(Gaming Set|Musical Instrument),/.test(l), `${l} is niet uitgepakt`);
    }
    const ambacht = bron.groepen.find(g => g.naam === "Artisan's Tools").leden;
    for (const los of ["Thieves' Tools", 'Herbalism Kit', "Healer's Kit", "Navigator's Tools"]) {
      assert.ok(!ambacht.includes(los), `${los} is geen ambacht`);
      assert.ok(bron.los.includes(los), `${los} staat nergens`);
    }
  });

  it('is op te halen en staat in de editor', () => {
    // Niet op het einde van de lijst toetsen: er komen bronnen bij.
    assert.match(lees('lib/bronnen.js'), /'gereedschap'/,
      'de route geeft hem niet vrij — dan laadt de editor een lege lijst');
    const s = lees('public/js/render-vaardigheden.js');
    assert.match(s, /async function _gereedschapLaden\(\)/);
    assert.match(s, /sel\('toolGroep'/, 'de Tool-option vraagt niet welk soort');
    assert.match(s, /case 'tool':\s+return _toolNamen\(k\.toolGroep \|\| ''\)/,
      'de eigen lijst bij Tool volgt de gekozen groep niet');
    assert.match(lees('routes/api.js'), /const toolGroep = soort === 'tool'/,
      'de server gooit de groep stil weg');
  });
});

describe('Een eigen lijst is een keuzelijst, geen tekstveld', () => {
  const s = () => lees('public/js/render-vaardigheden.js');

  it('biedt per soort aan wat er te kiezen valt', () => {
    assert.match(s(), /function _keuzeKandidaten\(k\)/);
    assert.match(s(), /case 'ability': return Object\.values\(AB_NAAM\)/);
    assert.match(s(), /case 'skill':\s+return SKILLS/);
    assert.match(s(), /uitErbij\(i, naam, j = null\)/, 'er valt niets bij te kiezen');
    assert.match(s(), /uitEraf\(i, naam, j = null\)/, 'een chip valt er niet af te halen');
  });

  it('valt terug op een tekstveld waar we de namen niet kennen', () => {
    // Vrije keuze heeft geen lijst; een keuzelijst zonder opties is erger dan
    // geen. Vandaar `null` en niet een lege array.
    assert.match(s(), /default:\s+return null;/);
    // Het commentaar erboven is langer geworden toen het vormmerk erbij kwam.
    assert.match(s(), /if \(!kan\) \{[\s\S]{0,900}placeholder="Namen, gescheiden door komma's"/);
  });

  it('leest de chips niet uit het formulier', () => {
    // De chips zijn de stand; `v('uit')` bestaat dan niet, en ze blindelings
    // uit het formulier lezen zou ze juist wissen — dezelfde val als bij de
    // spell lists.
    assert.match(s(), /k\.uit = veld === undefined\s*\?\s*_uitLijst\(was\)/);
  });
});

describe('Het maximum hoort bij de regel die de score verhoogt', () => {
  it('staat ook op een Ability Score-option', () => {
    assert.match(lees('public/js/render-vaardigheden.js'),
      /data-veld="abMax"/, 'de option heeft geen maximum');
    assert.match(lees('routes/api.js'),
      /const abMax = soort === 'ability'[\s\S]{0,120}Math\.min\(30,/,
      'de server bewaart het niet, of zonder bovengrens');
  });
});

describe('Een extra snelheid is meestal geen getal', () => {
  it('kent "gelijk aan je Speed" en "twee keer je Speed"', () => {
    const g = lees('public/js/geeft.js');
    assert.match(g, /export const BEWEGING_FORMULES = \[/);
    assert.match(g, /v: 'speed2'/);
    assert.match(lees('routes/api.js'), /const _BEWEGING_FORMULES = \['speed', 'speed2'\];/,
      'de server laat de formule niet door');
  });

  it('rekent hem om met de snelheid van het personage', () => {
    const g = lees('public/js/geeft.js');
    const m = g.match(/export function bewegingUit\(d, profiel = \{\}\) \{[\s\S]*?\n\}/);
    assert.ok(m, 'de functie staat er niet');
    const f = new Function('d', 'profiel', m[0].replace('export function bewegingUit(d, profiel = {}) {', '') .replace(/\}$/, '').replace(/^/, 'profiel = profiel || {};'));
    assert.equal(f({ formule: 'speed' }, { speed: '30 ft' }), 30);
    assert.equal(f({ formule: 'speed2' }, { speed: 30 }), 60);
    assert.equal(f({ bedrag: '40' }, {}), 40);
    // Zonder bekende snelheid geen verzonnen getal: dan hoort hij bij de
    // kenmerken en niet in een vakje op het blad.
    assert.equal(f({ formule: 'speed' }, {}), null);
  });

  it('zet een formule op het blad als een getal, niet als tekst', () => {
    assert.match(lees('public/js/geeft.js'),
      /d\.soort === 'beweging'\s+\? \(\(\) => \{[\s\S]{0,200}bewegingUit\(d, profiel\)/,
      'het blad krijgt "Climb gelijk aan je Speed" in plaats van een getal');
  });

  it('toont het cijfervakje alleen bij een aantal feet', () => {
    assert.match(lees('public/js/render-vaardigheden.js'),
      /if \(f === 'bedrag' && d\.soort === 'beweging'\) \{\s*\n\s*return d\.formule \? '' :/,
      'een getal naast "gelijk aan je Speed" zou niet weten wat het betekent');
  });
});
