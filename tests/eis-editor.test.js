// **Het bewerkformulier voor een prerequisite.**
//
// Eén regel per eis; binnen een regel staan de alternatieven naast elkaar.
// Regels naast elkaar zijn *en*, opties binnen een regel zijn *of* — dat is de
// vorm die de data vraagt (zie `docs/voorstel-prerequisites.md`).
//
// Twee dingen die hier stil fout kunnen gaan, en daarom bewaakt worden:
//
//  1. **Een waardeveld dat nergens op slaat.** Dat ging bij het keuzeveld mis
//     en de DM meldde het: *"hoe kun je proficiency in een spell hebben?"*
//     Hier zou het "kan spreuken casten, drempel 13" worden. Het veld volgt
//     dus de soort (`_EIS_WAARDE`), en bij een soortwissel gaat weg wat niet
//     meer past — anders blijft een `min` op een species plakken waar je hem
//     niet meer weg kunt halen.
//  2. **De server moet het aannemen.** Een formulier dat opslaat in een veld
//     dat de route wegfiltert, ziet er precies zo uit als een formulier dat
//     werkt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W  = path.join(__dirname, '..');
const RV = fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');
const API = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*\/\//.test(r)).join('\n');

describe('Het bewerkformulier voor een prerequisite', () => {
  const rv = kaal(RV), api = kaal(API);

  it('kent voor elke soort uit de inventaris een waardeveld', async () => {
    const E = await import('../public/js/eisen.js');
    const a = rv.indexOf('const _EIS_WAARDE = {');
    assert.ok(a > 0, '_EIS_WAARDE staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n};', a));
    for (const s of E.EIS_SOORTEN) {
      assert.match(blok, new RegExp(`\\b${s.v}:`), `${s.v} heeft geen waardeveld in de editor`);
    }
  });

  // Twee soorten hebben per definitie niets in te vullen; een leeg veld
  // ernaast is precies de verwarring die we bij het keuzeveld weghaalden.
  it('geeft "kan casten" geen invulveld', () => {
    const a = rv.indexOf('const _EIS_WAARDE = {');
    const blok = rv.slice(a, rv.indexOf('\n};', a));
    assert.match(blok, /caster:\s*\{\s*veld:\s*''\s*\}/, 'caster heeft toch een invulveld');
  });

  it('ruimt bij een soortwissel op wat niet meer past', () => {
    const a = rv.indexOf('eisSoort(g, i, soort) {');
    assert.ok(a > 0, 'eisSoort staat niet meer waar het stond');
    const blok = rv.slice(a, rv.indexOf('\n  },', a));
    assert.match(blok, /_EIS_WAARDE\[soort\]/, 'eisSoort kijkt niet wat er bij de nieuwe soort past');
    assert.match(blok, /const nieuw = \{ soort \}/, 'het oude deel wordt niet opnieuw opgebouwd');
  });

  it('stuurt de regels mee bij het opslaan', () => {
    assert.match(rv, /eisen: _eisLijst\(\),/, 'de regels gaan niet mee de deur uit');
  });

  it('laat de server ze aannemen, gesnoeid en niet geweigerd', () => {
    assert.match(api, /if \(b\.eisen !== undefined\) \{/, 'de route kijkt niet naar `eisen`');
    assert.match(api, /function _eisenUitBody\(body\)/, 'er is geen opschoner op de server');
    // Snoeien, niet weigeren: een onbekende soort valt weg, er komt geen 400.
    const a = api.indexOf('function _eisDeelUitBody(d)');
    const blok = api.slice(a, api.indexOf('\n}', api.indexOf('function _eisenUitBody')));
    assert.ok(!/res\.status\(400\)/.test(blok), 'een eis die niet klopt geeft een 400');
    assert.match(blok, /_EIS_SOORTEN\.includes\(soort\)/, 'de soort wordt niet getoetst');
  });

  it('kent op de server dezelfde soorten als in beeld', async () => {
    const E = await import('../public/js/eisen.js');
    const m = api.match(/const _EIS_SOORTEN = \[([\s\S]*?)\];/);
    assert.ok(m, '_EIS_SOORTEN staat niet meer op de server');
    const opServer = [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]);
    for (const s of E.EIS_SOORTEN) {
      assert.ok(opServer.includes(s.v), `${s.v} wordt door de server weggefilterd`);
    }
    // `tekst` is de ontsnapping en staat alleen op de server in de lijst —
    // in de editor kun je hem kiezen, dus hij moet er allebei in.
    assert.ok(opServer.includes('tekst'), 'de tekst-ontsnapping ontbreekt op de server');
  });

  it('heeft een knop die de zin uitleest', () => {
    assert.match(rv, /eisUitTekst\(\) \{/, 'de knop bestaat niet');
    const a = rv.indexOf('eisUitTekst() {');
    const blok = rv.slice(a, rv.indexOf('\n  },', a));
    assert.match(blok, /eisenUit\(/, 'hij gebruikt de parser niet');
    // Een voorstel, geen migratie: de zin zelf blijft staan.
    assert.ok(!/_edit\.vereist = ''/.test(blok), 'de oorspronkelijke zin wordt gewist');
  });
});
