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

  // **De derde plek waar het kon stranden: het openen van de editor.**
  // `_edit` wordt gezaaid uit een met de hand geschreven rijtje velden, en
  // `bewaar()` leest het formulier terug. Staat een veld niet in dat rijtje,
  // dan toont het venster een lege stand, stuurt het die lege stand op, en
  // gooit de route weg wat er stond — zonder dat er iets te zien is.
  // Zo gingen `elkLevel` (1 feature) en `acties` (102) verloren.
  //
  // Vandaar deze toets: niet "elkLevel komt voor", maar élk veld dat de
  // payload uit `_edit` haalt moet in de zaai staan. Een nieuw veld valt er
  // dan vanzelf door.
  it('zaait elk veld dat het formulier terugstuurt', () => {
    const a = rv.indexOf('  _edit = it');
    assert.ok(a > 0, 'de zaai van de editor staat er niet');
    const zaai = rv.slice(a, rv.indexOf('  if (it) _edit.maaksel', a));

    // **De láátste van de twee.** Er staan er twee in dit bestand: het
    // detailvenster bewaart alleen een beeld (`_bewaarBeeld`) en de editor
    // bewaart het formulier. `indexOf` gaf de eerste, en die leest uit `it` —
    // dus vond deze toets nul velden en bleef hij groen bij elke drift.
    const b = rv.lastIndexOf("await api.post('/progression/feature', {");
    assert.ok(b > 0, 'de opslagbeurt van een feature staat er niet');
    // Tot de accolade die hem sluit, geteld en niet gegokt: zoeken op een
    // regel met vaste witruimte gaf -1 zodra het commentaar eruit was, en
    // `slice(b, -1)` is dan de hele rest van het bestand — waarmee deze toets
    // velden uit een ándere opslagbeurt ging eisen.
    let diep = 0, eind = b;
    for (let i = rv.indexOf('{', b); i < rv.length; i++) {
      if (rv[i] === '{') diep++;
      else if (rv[i] === '}') { diep--; if (!diep) { eind = i; break; } }
    }
    assert.ok(eind > b, 'de payload is niet af te bakenen');
    const payload = rv.slice(b, eind);

    // Welke velden leest de payload uit `_edit`? (`_edit.oud` is de herkomst
    // van de regel zelf en `maaksel` wordt er los bij gezet.)
    const uit = new Set([...payload.matchAll(/_edit\.([A-Za-z_]+)/g)].map(m => m[1]));
    for (const veld of ['oud', 'maaksel']) uit.delete(veld);
    assert.ok(uit.size >= 15, `te weinig velden gevonden (${uit.size}) — is de payload verbouwd?`);

    for (const veld of [...uit].sort()) {
      assert.match(zaai, new RegExp(`\\b${veld}\\b`),
        `\`${veld}\` wordt opgestuurd maar bij het openen niet ingelezen — `
        + 'het venster toont dan een lege stand en de opslagbeurt wist wat er stond');
    }
  });

  // Een ontbrekende actierij betekent "volg de tekst", een lege rij betekent
  // "deze kost niets". Zaaien met `acties: []` zou die twee op één hoop gooien
  // en elke afgeleide pil in één klap vastzetten op niets.
  it('houdt "volg de tekst" en "kost niets" uit elkaar', () => {
    const a = rv.indexOf('  _edit = it');
    const zaai = rv.slice(a, rv.indexOf('  if (it) _edit.maaksel', a));
    assert.match(zaai, /\.\.\.\(Array\.isArray\(it\.acties\) \? \{ acties:/,
      'de actierij wordt onvoorwaardelijk gezaaid; een ontbrekende rij wordt dan een lege');
    assert.ok(!/acties: Array\.isArray\(it\.acties\) \? [^:]+ : \[\]/.test(zaai),
      'een ontbrekende actierij wordt als lege lijst gezaaid');
  });

  // Het vakje dat ontbrak. Drie plekken, en alle drie nodig: het blad toont
  // hem, de whitelist laat hem door, en de afdruk neemt hem mee.
  it('heeft een plek voor resistances op het blad', () => {
    // De zeven vakjes worden sinds 8 dec 2026 door één bouwsteen getekend
    // (`_profRijHtml`, met het herkomst-merkje erin), dus de veldnaam staat
    // niet meer los in een `onblur`. Wat deze regel bewaakt is onveranderd:
    // dát het vakje op het blad staat.
    assert.match(app, /_profRijHtml\('Resistances', 'resistances'/,
      'het spelersblad toont het veld niet');
    assert.match(api, /'languages', 'senses', 'resistances'/,
      'het profiel-whitelist kent het veld niet — dan wordt het stil weggegooid');
    assert.match(sheet, /profiel\.resistances/, 'de printbare sheet laat het weg');
  });
});
