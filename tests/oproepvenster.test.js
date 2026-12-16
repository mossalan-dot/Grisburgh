const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **De Spirit-reeks valt niet te automatiseren, en dat hoeft ook niet.**
// Zijn AC is "11 + the spell's level", zijn HP loopt per slotniveau op, en
// welke gedaante je koos verandert nog een regel. Dat uitrekenen zou neerkomen
// op het ontleden van proza, en een fout getal op een token ziet niemand.
//
// Het antwoord is een tussenscherm: de speler ziet wát hij neerzet, met de
// formule erbij, en vult HP en AC zelf in — voorgevuld waar de app het weet.
// Zo werd het ook voorgesteld.
describe('Het oproepvenster laat zien wat je neerzet', () => {
  const sm  = lees('public/js/summons.js');
  const api = lees('routes/api.js');
  const css = lees('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');

  it('krijgt een compact statblok mee in het aanbod', () => {
    assert.match(api, /function _summonStatblok\(sb\)/, 'de server stuurt geen statblok mee');
    const i = api.indexOf('function _summonStatblok(sb)');
    const blok = api.slice(i, api.indexOf('\n}', i));
    // Niet het hele blok: dat staat in het boek en hoort niet de deur uit.
    for (const veld of ['ac', 'hp', 'speed', 'size', 'type', 'senses']) {
      assert.ok(blok.includes(`'${veld}'`), `${veld} ontbreekt`);
    }
    assert.ok(!/traits|actions/.test(blok), 'de hele tekst gaat mee, en dat hoort niet');
    // En allebei de soorten aanbod dragen hem: een metgezel uit de bron én een
    // kaartje met een Roept op-benefit.
    assert.strictEqual((api.match(/statblok: _summonStatblok\(/g) || []).length, 2,
      'maar één van de twee soorten aanbod draagt zijn statblok');
  });

  it('toont hem boven de invulvakjes', () => {
    assert.match(sm, /function _statblokHtml\(def\)/, 'het venster toont geen statblok');
    assert.match(sm, /\$\{_statblokHtml\(def\)\}/, 'het wordt niet getekend');
    assert.ok(css.includes('.summon-statblok'), 'het blok heeft geen opmaak');
  });

  // **Ze stonden er alleen als de app zijn cijfers níét kende**, en dat was
  // precies verkeerd om: juist bij een wezen waarvan de getallen van je level
  // of je slotniveau afhangen wil je ze zien en bijstellen vóór je hem
  // neerzet.
  it('laat HP en AC altijd zien, voorgevuld waar het kan', () => {
    const i = sm.indexOf('<div class="summon-cijfervelden"');
    const blok = sm.slice(i, i + 1200);
    assert.ok(!/hidden/.test(blok.slice(0, 120)), 'de velden staan er weer alleen bij een onbekend wezen');
    assert.match(blok, /_getalUit\(def\.statblok\?\.hp\)/, 'HP wordt niet voorgevuld');
    assert.match(blok, /def\.statblok\?\.ac/, 'AC wordt niet voorgevuld');
    // Wat je vorige keer intikte wint: dan is het de tweede keer één klik.
    assert.ok(blok.indexOf('o.hp') < blok.indexOf('_getalUit(def.statblok'), 'de onthouden waarde komt niet eerst');
    // En een formule levert géén getal: "5 plus five times your Artificer
    // level" hoort de speler zelf uit te rekenen.
    const g = sm.indexOf('const _getalUit =');
    assert.match(sm.slice(g, g + 260), /\^\\s\*\(\\d\+\)/, 'hij pakt een getal middenin de zin');
  });

  it('verbergt alleen de hint als de gedaante bekend is', () => {
    const i = sm.indexOf('function _vormGewisseld()');
    const blok = sm.slice(i, sm.indexOf('\n}', i));
    assert.match(blok, /vak\.hidden = false;/, 'de velden verdwijnen weer bij een bekende gedaante');
    assert.match(blok, /hint\.hidden = sel\.selectedOptions\[0\]\?\.dataset\.bekend === '1'/,
      'de uitleg "zoek het op in je boek" staat er ook bij een wezen dat de app kent');
  });
});
