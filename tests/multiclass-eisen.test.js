// **"Iedere klasse heeft vereisten voor multiclass. Nu zijn ze volgens mij
// hardcoded."**
//
// Bijna: ze stonden in `bronnen/srd-multiclass-eisen.json` — dus niet in de
// code, maar wél in meegeleverde bron die een campagne niet kan bijstellen.
// Gevolg: een class die daar niet in staat (de Artificer en de Blood Hunter
// van deze campagne) had er helemaal geen, en een tafel die de eis laat
// vallen kon dat nergens zeggen.
//
// Nu dezelfde afspraak als bij `basis` (hit die, saves): wat de campagne zet
// wint, leeg betekent "neem wat de app weet".
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('De bron zelf', () => {
  const bron = JSON.parse(lees('bronnen/srd-multiclass-eisen.json'));

  it('kent de twaalf classes van de SRD', () => {
    assert.equal(Object.keys(bron).length, 12);
    assert.deepEqual(bron.Fighter.keuze.map(e => `${e.ability} ${e.minimum}`), ['str 13', 'dex 13']);
    assert.deepEqual(bron.Monk.eisen.map(e => `${e.ability} ${e.minimum}`), ['dex 13', 'wis 13']);
  });

  it('vult nooit allebei de lijsten', () => {
    // Dát is de reden dat de editor één lijst toont met een schakelaar
    // ernaast: "alle" of "één ervan". Komt er ooit een class met allebei,
    // dan valt deze toets om en klopt die vorm niet meer.
    for (const [naam, v] of Object.entries(bron)) {
      assert.ok(!((v.eisen || []).length && (v.keuze || []).length),
        `${naam} heeft eisen én keuze — dan dekt één schakelaar het niet`);
    }
  });
});

describe('Een campagne mag ze bijstellen', () => {
  it('laat het kaartje eerst naar de campagne kijken', () => {
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /function _mcVan\(klasse\) \{[\s\S]{0,300}_bron\?\.prog\?\.classes\?\.\[klasse\]\?\.multiclass/,
      'het kaartje leest alleen de meegeleverde bron');
    // Leeg is geen keuze: dan blijft de SRD gelden, zodat een latere
    // verbetering daaraan vanzelf meekomt.
    assert.match(rv, /if \(eigen && \(\(eigen\.eisen \|\| \[\]\)\.length \|\| \(eigen\.keuze \|\| \[\]\)\.length\)\)/,
      'een leeg blok overschrijft de bron');
  });

  it('laat de server hetzelfde voorrekenen', () => {
    const api = lees('routes/api.js');
    assert.match(api, /function _multiclassEisen\(klasse\) \{[\s\S]{0,600}_progHuidig\(\)\?\.classes\?\.\[klasse\]\?\.multiclass/,
      'de server rekent iets anders voor dan het kaartje toont');
  });

  it('bewaart ze, met een whitelist op de ability', () => {
    const api = lees('routes/api.js');
    assert.match(api, /if \(soort === 'class' && b\.multiclass !== undefined\) \{/,
      'de route gooit het veld stil weg');
    assert.match(api, /\.filter\(e => _EIS_AB\.includes\(e\.ability\) && e\.minimum\)/,
      'een verzonnen ability glipt erdoor');
    assert.match(api, /else delete houder\.multiclass;/,
      'leegmaken zet de SRD niet terug');
  });

  it('heeft er een blok voor in de editor van een class', () => {
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /function _mcVeldenHtml\(klasse, nu = null\)/);
    assert.match(rv, /maaksel\.soort === 'class'\s+\? _mcVeldenHtml/,
      'het blok staat niet bij een class');
    // Alleen bij een class: een species of een background multiclasst niet.
    assert.ok(!/maaksel\.soort === 'species'\s+\? _mcVeldenHtml/.test(rv));
    for (const h of ['mcErbij', 'mcWeg', 'mcHerteken']) {
      assert.ok(rv.includes(`${h}(`), `${h} ontbreekt`);
    }
  });

  it('heeft opmaak voor de rijen', () => {
    const css = lees('public/css/theme.css');
    // Op de regel zélf toetsen: `.vd-mc-rijen` bevat `.vd-mc-rij` als
    // deeltekst, dus een kale `includes` kon niet falen — dat liet de
    // kanarie zien.
    for (const k of ['.vd-mc-rij', '.vd-mc-rijen']) {
      assert.match(css, new RegExp(k.replace('.', '\\.') + '\\s*\\{'),
        k + ' heeft geen eigen regel — dan staat het als kale tekst');
    }
  });
});
