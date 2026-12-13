// **Immuun voor een conditie is iets anders dan immuun voor schade.**
//
// Het stond samen onder *Immunity*, met één tekstveld dat zowel Fire als
// Charmed aannam — en allebei landden ze in het vakje *Resistances* op het
// blad, waar "Charmed" leest als een schadesoort die niet bestaat. Negen
// features in Grisburgh geven een conditie-immuniteit; er stond er één
// vastgelegd, en die stond in het verkeerde veld.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('Condition Immunity is een eigen benefit', () => {
  const api = kaal(lees('routes/api.js'));
  const rv  = kaal(lees('public/js/render-vaardigheden.js'));
  const app = kaal(lees('public/js/app.js'));
  const sheet = kaal(lees('lib/character-sheet.js'));

  it('staat in de woordenschat en bij de server', async () => {
    const G = await import('../public/js/geeft.js');
    assert.ok(G.GEEFT_SOORTEN.some(s => s.v === 'conditie'), 'de soort staat niet in de editor');
    assert.match(api, /const _GEEFT_SOORTEN = \[[\s\S]*?'conditie'/,
      'de server filtert de soort weg — dan bewaart de editor hem niet');
  });

  it('heeft een eigen vakje op het blad, niet dat van Resistances', async () => {
    const G = await import('../public/js/geeft.js');
    assert.strictEqual(G.BLADVELD.conditie(), 'condImmunities');
    assert.strictEqual(G.BLADVELD.immunity(), 'resistances',
      'schade-immuniteit hoort juist wél bij Resistances');
    // En de hele weg: het vakje, de whitelist die hem doorlaat, de afdruk.
    // De zeven vakjes worden sinds 8 dec 2026 door één bouwsteen getekend
    // (`_profRijHtml`, met het herkomst-merkje erin), dus de veldnaam staat
    // niet meer los in een `onblur`. Wat deze regel bewaakt is onveranderd:
    // dát het vakje op het blad staat.
    assert.match(app, /_profRijHtml\('Condition Immunities', 'condImmunities'/,
      'het spelersblad toont het veld niet');
    assert.match(api, /'resistances', 'condImmunities'/,
      'de profiel-whitelist kent het veld niet — dan wordt het stil weggegooid');
    assert.match(sheet, /profiel\.condImmunities/, 'de printbare sheet laat het weg');
  });

  it('zegt in woorden wat er staat, en verwart de twee niet', async () => {
    const G = await import('../public/js/geeft.js');
    assert.strictEqual(G.deelTekst({ soort: 'conditie', naam: 'Charmed' }),
      'immunity voor de Charmed condition');
    assert.strictEqual(G.deelTekst({ soort: 'immunity', schade: 'Poison' }),
      'immunity voor Poison damage');
  });

  it('biedt condities aan bij de conditie en schadesoorten bij Immunity', () => {
    const a = rv.indexOf('function _geeftSuggesties(');
    const blok = rv.slice(a, rv.indexOf('function _tellerNamen('));
    assert.match(blok, /d\.soort === 'conditie' && sleutel === 'naam'/,
      'bij een conditie krijg je geen lijst — dan tik je hem over');
    assert.match(blok, /d\.soort === 'immunity' && sleutel === 'schade'\) return SCHADESOORTEN;/,
      'Immunity biedt nog condities aan; dan kun je dezelfde immuniteit op twee manieren invoeren');
  });
});

// **Een waarde die in geen enkele lijst staat, doet niets.** Hij komt niet op
// het blad, valt buiten elk filter, en je ziet er niets van. De velden waren
// vrije tekst voordat de editor zijn lijsten kreeg; dit houdt bij wat daar nog
// uit kan komen.
describe('De lijsten dekken wat er in de seed staat', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));

  // De lijst verhuisde op 13 dec 2026 naar geeft.js (als WAPEN_PROFS), omdat de
  // Option-rij *Weapon* en `keuzeOpties` op de server hem ook nodig hebben.
  it('kent de vier helften van de wapentabel en Improvised Weapons', async () => {
    const { WAPEN_PROFS, WAPEN_GROEPEN, WAPENS } = await import('../public/js/geeft.js');
    for (const n of ['Simple Weapons', 'Martial Weapons', 'Simple Melee Weapons',
      'Simple Ranged Weapons', 'Martial Melee Weapons', 'Martial Ranged Weapons',
      'Improvised Weapons', 'Firearms']) {
      assert.ok(WAPEN_PROFS.includes(n), `${n} ontbreekt — dan is die waarde vrije tekst die niets doet`);
    }
    // De categorieën vooraan: dat is wat een feature meestal geeft.
    assert.deepStrictEqual(WAPEN_PROFS.slice(0, 2), ['Simple Weapons', 'Martial Weapons']);
    assert.deepStrictEqual(WAPEN_PROFS, [...WAPEN_GROEPEN, ...WAPENS]);
    // En de losse namen zijn niet meer die handvol van zeven: "proficiency with
    // the scimitar" moet te kiezen zijn, niet in te tikken.
    assert.ok(WAPENS.length > 30, `maar ${WAPENS.length} wapennamen — dat is weer een handlijst`);
    assert.ok(WAPENS.includes('Scimitar') && WAPENS.includes('Quarterstaff'));
    // En de editor leest hem daar, niet uit een eigen kopie.
    assert.ok(/WAPEN_PROFS/.test(rv) && !/_WAPEN_KEUZE = \[/.test(rv),
      'render-vaardigheden.js houdt nog een eigen wapenlijst');
  });

  it('laat het opschoonscript zeggen wat het doet en waarom', () => {
    const sc = lees('scripts/benefits-nalopen.js');
    assert.match(sc, /waarom:/, 'de correcties noemen geen reden');
    assert.match(sc, /Proefronde — draai opnieuw met --schrijf/, 'het script schrijft zonder proefronde');
    assert.match(sc, /voor-nalopen/, 'er wordt geen kopie naast gezet');
  });
});
