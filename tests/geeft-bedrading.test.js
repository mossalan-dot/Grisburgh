// **De regel én zijn bedrading.** `geeft.js` kent de regel en wordt los
// getoetst; dit gaat erover dat het veld de hele weg aflegt — van het
// formulier naar de server naar het blad. Drie plekken waar het stil kan
// stranden, en de derde is er een die deze app eerder heeft gekost: de
// whitelist van het spelersprofiel zwijgt over wat hij niet kent.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*\/\//.test(r)).join('\n');

describe('Wat een feature geeft, van formulier tot blad', () => {
  const rv = kaal(lees('public/js/render-vaardigheden.js'));
  const api = kaal(lees('routes/api.js'));
  const app = kaal(lees('public/js/app.js'));
  const sheet = kaal(lees('lib/character-sheet.js'));

  it('stuurt de gaven mee bij het opslaan', () => {
    assert.match(rv, /geeft: _geeftLijst\(\)/, 'het formulier stuurt `geeft` niet mee');
  });

  it('laat de server ze aannemen, gesnoeid en niet geweigerd', () => {
    assert.match(api, /if \(b\.geeft !== undefined\) \{/, 'de route kijkt niet naar `geeft`');
    const a = api.indexOf('function _geeftDeelUitBody(d)');
    assert.ok(a > 0, 'de opschoner staat er niet');
    const blok = api.slice(a, api.indexOf('const _geeftUitBody'));
    assert.ok(!/res\.status\(400\)/.test(blok), 'een gave die niet klopt geeft een 400');
    assert.match(blok, /_GEEFT_SOORTEN\.includes\(soort\)/, 'de soort wordt niet getoetst');
    // De voorwaarde moet bewaard blijven: zonder `mits` zet de app straks een
    // Rage-resistance blijvend op het blad.
    assert.match(blok, /const mits = tekst\(d\.mits/, 'de voorwaarde wordt niet bewaard');
  });

  it('kent op de server dezelfde soorten als in beeld', async () => {
    const G = await import('../public/js/geeft.js');
    const m = api.match(/const _GEEFT_SOORTEN = \[([\s\S]*?)\];/);
    assert.ok(m, '_GEEFT_SOORTEN staat niet op de server');
    const opServer = [...m[1].matchAll(/'([a-z]+)'/g)].map(x => x[1]);
    for (const s of G.GEEFT_SOORTEN) {
      assert.ok(opServer.includes(s.v), `${s.v} wordt door de server weggefilterd`);
    }
  });

  // **De weg terug.** De route bewaarde `geeft` bij elke feature (dat staat
  // hierboven), maar het inlezen deed het alleen bij een feat en een boon: een
  // class feature kreeg zijn benefits niet terug, de editor hertekende ze als
  // leeg, en een volgende opslagbeurt stuurde een lege lijst. Gemeld als
  // "opgeslagen en daarna is het verdwenen" — en gemeten: op productie stónden
  // ze, Tinker's Magic had zijn spreuk Mending én zijn teller.
  //
  // De zes bouwers staan los omdat de progressie zijn features op zes plekken
  // bewaart. Wat eraf komt hoort gelijk te zijn, dus dat is wat deze toets
  // vastlegt — niet "geeft komt érgens voor", want zo bleef dit maanden
  // onzichtbaar.
  it('leest de gaven terug bij élke soort feature, niet alleen bij een feat', () => {
    const a = rv.indexOf('const zet = (o) => {');
    assert.ok(a > 0, 'de bouwer van de lijst staat er niet');
    const blok = rv.slice(a, rv.indexOf('_voegLevelsSamen(uit);', a));
    const bouwers = [...blok.matchAll(/zet\(\{ soort: '([a-z]+)'[^\n]*/g)];
    // class, subclass, species, variant — de feat en de boon staan ná
    // `_voegLevelsSamen` en worden hieronder apart nagekeken.
    assert.deepStrictEqual(bouwers.map(x => x[1]), ['class', 'subclass', 'species', 'variant'],
      'er zijn bouwers bij- of afgegaan; kijk of ze dezelfde velden dragen');
    for (const b of bouwers) {
      assert.match(b[0], /geeft: f\.geeft \|\| \[\]/,
        `een ${b[1]}-feature krijgt zijn benefits niet terug — ze zijn wél opgeslagen`);
    }
    // En de twee die het altijd al deden, zodat dit niet omslaat in het
    // tegenovergestelde.
    const rest = rv.slice(rv.indexOf('_voegLevelsSamen(uit);'));
    for (const soort of ['feat', 'boon']) {
      const r = rest.match(new RegExp(`zet\\(\\{ soort: '${soort}'[^\\n]*`));
      assert.ok(r && /geeft: f\.geeft \|\| \[\]/.test(r[0]), `${soort} leest geeft niet`);
    }
  });

  // Het vakje dat ontbrak. Drie plekken, en alle drie nodig: het blad toont
  // hem, de whitelist laat hem door, en de afdruk neemt hem mee.
  it('heeft een plek voor resistances op het blad', () => {
    assert.match(app, /_saveProfileField\('resistances'/, 'het spelersblad toont het veld niet');
    assert.match(api, /'languages', 'senses', 'resistances'/,
      'het profiel-whitelist kent het veld niet — dan wordt het stil weggegooid');
    assert.match(sheet, /profiel\.resistances/, 'de printbare sheet laat het weg');
  });
});
