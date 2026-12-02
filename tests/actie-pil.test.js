// **Wat een feature je kost, afgeleid uit zijn eigen tekst.**
//
// "Kan ik dit met mijn Bonus Action?" is de vraag die je midden in een gevecht
// stelt, en het antwoord staat er al letterlijk. Geteld over 1970
// featureteksten: 183 zeggen iets met een Bonus Action, 66 met een Reaction en
// 83 met een action. Met de hand invullen zou 332 keer typen zijn voor iets dat
// er staat — en bij de class- en subclassfeatures (de grote helft) zou het
// nooit gebeuren.
//
// De valkuil die hier bewaakt wordt: **"take the Attack action" is een
// voorwaarde, geen gift.** 41 teksten zeggen "when you take the Attack action,
// you can…"; die mogen geen pil krijgen, anders draagt elke martial feature er
// een en betekent de pil niets meer.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');

describe('De actie uit de tekst lezen', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('leest de twee schrijfwijzen van elke soort', () => {
    assert.deepEqual(G.actiesUitTekst('You can enter it as a Bonus Action.'), ['bonus']);
    assert.deepEqual(G.actiesUitTekst('You can take a Bonus Action to move it.'), ['bonus']);
    assert.deepEqual(G.actiesUitTekst('You can take a Reaction to roll 1d4.'), ['reactie']);
    assert.deepEqual(G.actiesUitTekst('As a Reaction, you halve the damage.'), ['reactie']);
    assert.deepEqual(G.actiesUitTekst('As a Magic action, you cast it.'), ['actie']);
    assert.deepEqual(G.actiesUitTekst('You can take the Magic action to do so.'), ['actie']);
    // De oudere schrijfwijze staat nog in 47 teksten.
    assert.deepEqual(G.actiesUitTekst('As an action, you unleash it.'), ['actie']);
  });

  it('zet geen pil bij een voorwaarde', () => {
    assert.deepEqual(G.actiesUitTekst('When you take the Attack action, you can make one extra attack.'), [],
      '"take the Attack action" is een voorwaarde — 41 teksten zeggen dat');
    assert.deepEqual(G.actiesUitTekst('You can use the Dodge action.'), [],
      'alleen een actie noemen is nog niet er een geven');
  });

  it('geeft er meer dan één als de tekst dat zegt', () => {
    const uit = G.actiesUitTekst('As a Magic action you cast it, and you can repeat it as a Bonus Action.');
    assert.deepEqual([...uit].sort(), ['actie', 'bonus']);
  });

  it('zwijgt bij een tekst die er niets over zegt', () => {
    for (const t of ['', null, undefined, 'Je snelheid wordt 40 ft.']) {
      assert.deepEqual(G.actiesUitTekst(t), [], `${JSON.stringify(t)} levert toch een pil`);
    }
  });

  it('kent drie soorten, elk met een icoon uit de sprite', () => {
    assert.deepEqual(G.ACTIE_SOORTEN.map(o => o.v), ['reactie', 'bonus', 'actie']);
    const sprite = fs.readFileSync(path.join(W, 'public/img/icons.svg'), 'utf8');
    for (const o of G.ACTIE_SOORTEN) {
      assert.ok(sprite.includes(`id="icon-${o.icon}"`), `${o.icon} staat niet in de sprite`);
      assert.ok(/^[A-Z]/.test(o.label), `${o.label} is geen PHB-term met hoofdletter`);
    }
  });

  // De volgorde is niet willekeurig: een Reaction is de specifiekste en
  // staat vooraan, zodat hij bij een tekst met twee soorten als eerste leest.
  it('houdt de volgorde van specifiek naar algemeen', () => {
    const uit = G.actiesUitTekst('As a Reaction you may, and as a Bonus Action you may too.');
    assert.deepEqual(uit, ['reactie', 'bonus']);
  });
});

describe('De pil op het kaartje', () => {
  const rv = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

  it('staat op het open én het dichte kaartje', () => {
    // De definitie telt niet mee, dus één aftrekken. De twee aanroepen staan
    // in verschillende vormen (de ene kaal, de andere in een ternair), dus
    // tellen is hier eerlijker dan op één patroon matchen.
    const alle = (rv.match(/_actiePillenHtml\(it\)/g) || []).length;
    assert.equal(alle - 1, 2, 'de pil staat niet op allebei de kaartjes');
    assert.match(rv, /\$\{_actiePillenHtml\(it\)\}/, 'het open kaartje mist de pil');
    assert.match(rv, /\$\{it\.pill \? '' : _actiePillenHtml\(it\)\}/, 'het dichte kaartje mist de pil');
  });

  // **Op 2 dec 2026 is de pil van een afleiding een afleiding mét afdruk
  // geworden.** Hij las alleen de tekst; nu wint `acties` op de feature zodra
  // de DM hem zette — gevraagd, en het is dezelfde afspraak als overal: de app
  // rekent voor, de DM tekent af. De bewering over `actiesUitTekst` is dus
  // vervangen en niet aangepast: die legde vast dat de tekst het énige
  // antwoord was.
  it('leest wat de DM zei, en anders de tekst van de feature', () => {
    const m = rv.match(/function _actiePillenHtml\(it\) \{[\s\S]*?\n\}/);
    assert.ok(m, '_actiePillenHtml staat er niet');
    assert.match(m[0], /actiesVan\(\{ \.\.\.it, desc: _tekst\(it\) \}\)/,
      'de pil gaat niet langs de gedeelde regel');
    assert.match(m[0], /if \(!acties\.length\) return '';/,
      'een feature zonder actie krijgt toch een lege pil');
    // De tooltip hoort te zeggen wáár het vandaan komt — maar alleen als het
    // een lezing is. Staat het vast, dan is "gelezen uit de tekst" een leugen.
    assert.match(m[0], /Array\.isArray\(it\.acties\)[\s\S]{0,120}gelezen uit de tekst/,
      'de pil zegt niet of hij een lezing is of een keuze');
  });

  it('laat de DM de drie kosten zelf aanvinken', () => {
    assert.match(rv, /function _actieVelden\(e\)/, 'het blok staat er niet');
    assert.match(rv, /window\.vaardigheden\.actieKost\(/, 'er valt niets aan te vinken');
    // Terug naar de afleiding moet kunnen, en dat is iets anders dan alles
    // uitvinken: een lege rij betekent "deze kost niets".
    assert.match(rv, /actieTerug\(\) \{[\s\S]{0,160}delete _edit\.acties;/,
      'je kunt niet terug naar wat de tekst zegt');
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    assert.match(api, /if \(b\.acties === null \|\| b\.acties === undefined\) delete regel\.acties;/,
      'de server kent het verschil tussen "volg de tekst" en "kost niets" niet');
    assert.match(api, /const _ACTIE_KOST = \['reactie', 'bonus', 'actie'\];/);
  });

  it('kent de twaalf actions van de PHB 2024', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(G.ACTIE_WAT.length, 12);
    for (const w of ['Dodge', 'Disengage', 'Help', 'Attack', 'Magic', 'Utilize']) {
      assert.ok(G.ACTIE_WAT.includes(w), `${w} ontbreekt`);
    }
    // Cunning Action kost een Bonus Action en ís Dash, Disengage of Hide —
    // dus welke action het is hangt aan de kost, niet aan de feature.
    assert.equal(G.actieTitel({ kost: 'bonus', wat: ['Dash', 'Disengage', 'Hide'] }),
      'Bonus Action — Dash, Disengage of Hide');
    assert.equal(G.actieTitel({ kost: 'actie', wat: [] }), 'Action');
  });

  it('laat een lege rij "kost niets" betekenen, en geen afleiding', async () => {
    const G = await import('../public/js/geeft.js');
    const tekst = 'You can take the Dodge action as a Bonus Action.';
    assert.deepEqual(G.actiesVan({ desc: tekst }).map(a => a.kost), ['bonus'],
      'zonder eigen keuze wordt de tekst niet gelezen');
    assert.deepEqual(G.actiesVan({ desc: tekst, acties: [] }), [],
      'een lege rij valt terug op de tekst — dan kan de DM een foute lezing niet weghalen');
    assert.deepEqual(G.actiesVan({ desc: tekst, acties: [{ kost: 'reactie' }] }).map(a => a.kost),
      ['reactie'], 'de keuze van de DM wint niet');
    // Onzin hoort er niet in te glippen.
    assert.deepEqual(G.actiesVan({ desc: '', acties: [{ kost: 'onzin' }] }), []);
  });

  it('heeft opmaak voor elke soort', () => {
    const css = fs.readFileSync(path.join(W, 'public/css/theme.css'), 'utf8');
    for (const v of ['bonus', 'reactie', 'actie']) {
      assert.ok(css.includes(`.vaardig-actie-pil--${v}`), `${v} heeft geen eigen tint`);
    }
  });
});
