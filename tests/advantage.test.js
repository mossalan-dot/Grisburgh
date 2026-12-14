// **Advantage als benefit.**
//
// 140 zinnen in de featureteksten van Grisburgh zeggen "you have advantage on
// …" — de grootste groep die nog niet uit te drukken was. Ze vallen in vijf
// vormen: saving throw (65), ability check (38), attack roll (28), initiative
// (4) en D20 Test (5). Waaróp is dus een keuzelijst; waar het precies over
// gaat blijft een tekstveld, want dat is per zin anders.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('Advantage kent vijf vormen en een eigen bijzonderheid', () => {
  const api = kaal(lees('routes/api.js'));
  const rv  = kaal(lees('public/js/render-vaardigheden.js'));

  it('staat in de editor en bij de server', async () => {
    const G = await import('../public/js/geeft.js');
    assert.ok(G.GEEFT_SOORTEN.some(s => s.v === 'advantage'), 'de soort staat niet in de editor');
    assert.match(api, /'conditie', 'advantage'/, 'de server filtert de soort weg');
    const opServer = (api.match(/const _ADV_WAAROP = \[([^\]]*)\]/) || [,''])[1]
      .match(/'([a-z0-9]+)'/g)?.map(x => x.slice(1, -1)) || [];
    for (const o of G.ADVANTAGE_WAAROP.map(x => x.v)) {
      assert.ok(opServer.includes(o), `${o} kan gekozen worden maar de server kent hem niet`);
    }
  });

  it('heeft altijd het bijzonderhedenveld naast de keuzelijst', () => {
    // Zonder dat veld kun je alleen "advantage op saving throws" zeggen, en
    // dat is bij 65 van de 65 zinnen te weinig: er staat altijd bij waarop,
    // waartegen of waarbij.
    const m = rv.match(/advantage:\s*\{ velden: \[([^\]]*)\]/);
    assert.ok(m, 'de advantage-rij heeft geen velden');
    const velden = [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]);
    assert.deepStrictEqual(velden, ['waarop', 'wie', 'naam'],
      'het bijzonderhedenveld staat er niet, of niet naast de keuzelijst');
  });

  // **En voor wie.** 12 van de 153 advantage-zinnen gaan over anderen (Kobold
  // · Draconic Cry, Rage of the Wilds, Invoke Duplicity) en 4 gaan juist de
  // andere kant op: iemand heeft advantage **tegen jou**. Dat stond woordelijk
  // in het bijzonderhedenveld, en daar is het geen bijzonderheid maar het
  // verschil tussen een voordeel en een nadeel.
  it('zegt voor wie de advantage geldt', async () => {
    const G = await import('../public/js/geeft.js');
    assert.deepStrictEqual(G.ADVANTAGE_WIE.map(o => o.v), ['', 'ander', 'party', 'tegen']);
    // Jezelf is de standaard en zegt niets extra's: 137 van de 153.
    assert.strictEqual(G.ADVANTAGE_WIE[0].zin, '');
    assert.strictEqual(G.deelTekst({ soort: 'advantage', waarop: 'save' }),
      'advantage op saving throws');
    assert.match(G.deelTekst({ soort: 'advantage', waarop: 'attack', wie: 'party' }),
      /voor jou en je party$/);
    assert.match(G.deelTekst({ soort: 'advantage', waarop: 'attack', wie: 'tegen' }),
      /tegen jou$/);
    // De voorwaarde blijft achteraan staan, ook met een doel ervoor.
    assert.match(G.deelTekst({ soort: 'advantage', waarop: 'attack', wie: 'party', mits: 'while Raging' }),
      /voor jou en je party — while Raging$/);
    // En de route bewaart hem, met een whitelist: een verzonnen doel zou een
    // zin opleveren die niemand kan lezen.
    const api = require('../routes/api.js');
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'advantage', waarop: 'save', wie: 'party' }]),
      [{ soort: 'advantage', waarop: 'save', wie: 'party' }]);
    assert.deepStrictEqual(api.geeftUitBody([{ soort: 'advantage', waarop: 'save', wie: 'iedereen' }]),
      [{ soort: 'advantage', waarop: 'save' }]);
  });

  it('zet een naam vóór en een bepaling achter de worp', async () => {
    const G = await import('../public/js/geeft.js');
    const z = (d) => G.deelTekst({ soort: 'advantage', ...d });
    // Een ability of skill is een bijvoeglijk woord; een bepaling begint klein.
    assert.strictEqual(z({ waarop: 'save',  naam: 'Dexterity' }), 'advantage op Dexterity saving throws');
    assert.strictEqual(z({ waarop: 'check', naam: 'Stealth' }),   'advantage op Stealth ability checks');
    assert.strictEqual(z({ waarop: 'attack', naam: 'tegen ondoden' }), 'advantage op attack rolls tegen ondoden');
    assert.strictEqual(z({ waarop: 'initiative' }), 'advantage op Initiative rolls');
  });

  it('weigert een regel zonder waarop, want die is niet te lezen', () => {
    const a = api.indexOf("case 'advantage': {");
    assert.ok(a > 0, 'de server kent de soort niet');
    const blok = api.slice(a, a + 400);
    assert.match(blok, /if \(!_ADV_WAAROP\.includes\(w\)\) return null;/,
      'een regel zonder geldige waarop wordt bewaard');
  });

  it('komt niet in een vakje op het blad terecht', async () => {
    // Het is geen lijstje maar een omstandigheid, en het geldt vaak alleen
    // soms. Een vakje "Advantage" zou liegen.
    const G = await import('../public/js/geeft.js');
    assert.strictEqual(G.BLADVELD.advantage(), null);
    assert.strictEqual(G.landtOpBlad({ soort: 'advantage', waarop: 'save' }), false);
  });
});

// **En waar een speler het ziet.** "Dit levert hij op" bestond alleen bij het
// kiezen van een feat; een class feature of species trait toonde zijn benefits
// nergens op zijn eigen kaart. Zolang alleen feats ze droegen viel dat niet op.
describe('Een feature toont op zijn eigen kaart wat hij oplevert', () => {
  const rp = kaal(lees('public/js/render-progressie.js'));

  it('heeft een blok voor een feature die je gewoon krijgt', () => {
    assert.match(rp, /function _geeftVanFeature\(f\)/,
      'alleen een feat laat zijn benefits zien');
  });

  it('en dat blok staat in het detailvenster van die feature', () => {
    assert.match(rp, /\$\{_geeftVanFeature\(f\)\}/,
      'het blok wordt nergens getoond');
  });

  it('scheidt wat op je blad komt van wat alleen soms geldt', () => {
    const a = rp.indexOf('function _geeftVanFeature(f)');
    const blok = rp.slice(a, a + 1600);
    assert.match(blok, /isVoorwaardelijk\(d\) \? 'mits' : landtOpBlad\(d\) \? 'blad' : 'kenmerk'/,
      'alle regels zien er hetzelfde uit — dan lijkt een voorwaardelijke gave iets wat altijd geldt');
    assert.match(blok, /geeft\.filter\(d => !isVoorwaardelijk\(d\)\)[\s\S]{0,120}geeft\.filter\(isVoorwaardelijk\)/,
      'de voorwaardelijke regels staan niet onderaan');
  });
});
