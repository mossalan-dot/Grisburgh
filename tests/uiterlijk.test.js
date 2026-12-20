const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Hoe zie je eruit?**
//
// Het enige blok van het officiële blad dat de app helemaal miste. Gemeten op
// 20 dec 2026: van de elf spelers in Grisburgh had er geen één een leeftijd,
// een lengte of een oogkleur — niet in de maker, niet op het spelersprofiel,
// niet op het geprinte blad. *Alignment* stond wél in de maker, maar kwam
// nergens op dat blad terug.
//
// Eén lijst voor vier plekken: de maker vraagt ze, de route neemt ze aan, het
// kaartje bewerkt ze en het blad drukt ze af. Vier kopieën van dezelfde
// opsomming lopen uiteen, dus die lijst staat in `lib/personage-concept.js`
// en de maker krijgt hem over de lijn — net als de alignments.
describe('Hoe je eruitziet', () => {
  const concept = require('../lib/personage-concept.js');
  const api = lees('routes/api.js');
  const pm  = lees('public/js/personage-maken.js');
  const rc  = lees('public/js/render-campagne.js');
  const cs  = lees('lib/character-sheet.js');

  it('is één lijst met de velden die het blad ook kent', () => {
    assert.ok(Array.isArray(concept.UITERLIJK), 'UITERLIJK bestaat niet');
    const keys = concept.UITERLIJK_KEYS;
    for (const k of ['leeftijd', 'lengte', 'gewicht', 'ogen', 'haar', 'huid', 'voornaamwoorden', 'geloof']) {
      assert.ok(keys.includes(k), `${k} ontbreekt`);
    }
    // Elk veld heeft een label en een voorbeeld: zonder voorbeeld weet je bij
    // "Lengte" niet of er 1,78 of 178 verwacht wordt — en dat is precies de
    // reden dat het vrije tekst is.
    for (const v of concept.UITERLIJK) {
      assert.ok(v.label, `${v.key} heeft geen label`);
      assert.ok(v.hint, `${v.key} heeft geen voorbeeld`);
    }
  });

  it('wordt op alle vier de plekken gebruikt', () => {
    assert.match(api, /for \(const veld of personageConcept\.UITERLIJK_KEYS\)/,
      'de route neemt de velden niet aan');
    assert.match(api, /uiterlijk: personageConcept\.UITERLIJK,/,
      'de maker krijgt de lijst niet over de lijn');
    assert.match(api, /personageConcept\.UITERLIJK_KEYS\s*\n?\s*\.map\(k => \[k, String\(c\[k\]/,
      'bij het gunnen blijven ze in het concept hangen');
    assert.match(pm, /id: 'uiterlijk'/, 'de maker heeft geen stap');
    assert.match(pm, /get velden\(\) \{ return \(P\.bronnen\?\.uiterlijk/,
      'de stap bewaart niets — een kale lijst is hier leeg bij het definiëren');
    for (const k of concept.UITERLIJK_KEYS) {
      assert.ok(new RegExp(`key: '${k}'`).test(rc), `${k} staat niet op het kaartje`);
    }
    assert.match(api, /uiterlijk: \[/, 'het blad krijgt de velden niet mee');
    assert.match(cs, /class="ident"/, 'het blad drukt ze niet af');
  });

  it('laat weg wat niet is ingevuld', () => {
    // Een rij lege vakjes om met pen in te vullen is iets anders dan een blad
    // dat de stand toont, en de rest van dit blad toont de stand.
    const i = api.indexOf('uiterlijk: [');
    assert.match(api.slice(i, i + 500), /\.filter\(v => v\.waarde\)/,
      'lege velden komen toch op het blad');
    assert.match(cs, /\(p\.uiterlijk \|\| \[\]\)\.length \? `/,
      'de strook staat er ook als er niets is ingevuld');
  });

  it('zet alignment op het blad, want die stond er nergens', () => {
    const i = api.indexOf('uiterlijk: [');
    assert.match(api.slice(i, i + 300), /entity\.data\?\.alignment/,
      'alignment komt nog steeds niet op papier');
  });

  it('houdt persoonlijkheid één veld, met een suggestie', () => {
    // Vier losse velden (Traits, Ideals, Bonds, Flaws) zijn een formulier te
    // veel; 8 van de 11 spelers gebruiken het ene vrije veld al. De suggestie
    // zegt wát erin kan zonder het af te dwingen.
    assert.match(rc, /Traits, Ideals, Bonds, Flaws/, 'de suggestie ontbreekt');
    assert.ok(!/key: 'ideals'/.test(rc), 'er zijn alsnog losse velden bijgekomen');
  });
});
