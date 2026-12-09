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
  //
  // **En "zet het op alle zes" bleek niet genoeg.** Dat stond er als afspraak
  // in het commentaar, en vijf velden stonden er alsnog maar op twee:
  // `geeftSpreuk`, `eisen`, `vereist`, `vereistLevel`, `sluitAan` en
  // `categorie`. Zo werd *Alchemist Spells* gemeld — de spells uit zijn tabel
  // sloeg je op, bij het heropenen was de lijst leeg, en de opslagbeurt daarna
  // wiste hem ook op de server. Gemeten: in de hele campagne droeg **nul** van
  // de features een `geeftSpreuk`, terwijl 175 features spells in hun eigen
  // tekst noemen. Daarom toetst dit niet meer per veld maar de vórm: één
  // functie, zes aanroepers. Een nieuw veld kan dan niet meer bij één bouwer
  // vergeten worden.
  it('leest élke soort feature met dezelfde ene functie terug', () => {
    const a = rv.indexOf('const _featureVelden = (f) => ({');
    assert.ok(a > 0, 'de gedeelde velden staan niet in één functie — dan lopen de zes weer uiteen');
    const bouwers = [...rv.matchAll(/zet\(\{ soort: '([a-z]+)'[^\n]*/g)];
    assert.deepStrictEqual(bouwers.map(x => x[1]), ['class', 'subclass', 'species', 'variant', 'feat', 'boon'],
      'er zijn bouwers bij- of afgegaan');
    for (const b of bouwers) {
      assert.match(b[0], /\.\.\._featureVelden\(f\)/,
        `een ${b[1]}-feature bouwt zijn velden zelf op in plaats van via de ene functie`);
      // En niets ernaast: een bouwer die er een veld bíj zet, zet het bij één.
      const eigen = b[0].replace(/\.\.\._featureVelden\(f\)/, '').match(/\b([a-zA-Z]+):/g) || [];
      assert.deepStrictEqual([...new Set(eigen)].sort(),
        [...new Set(eigen.filter(k => ['soort:', 'bron:', 'sub:', 'level:'].includes(k)))].sort(),
        `${b[1]} draagt een eigen veld naast de gedeelde — dat hoort in _featureVelden`);
    }
  });

  // En wat die ene functie draagt, moet dekken wat de route kán bewaren. Anders
  // is het weer hetzelfde gat, alleen op één plek in plaats van vier.
  it('draagt elk veld dat de route op een feature bewaart', () => {
    const a = rv.indexOf('const _featureVelden = (f) => ({');
    const velden = rv.slice(a, rv.indexOf('  });', a));
    // Wat de route uit `f` kan hebben gezet. `name`/`desc` heten in het
    // kaartje `naam`/`desc`, en `bron` is daar de vindplaats (`bronTekst`).
    const anders = { name: 'naam', bron: 'bronTekst' };
    const route = api.slice(api.indexOf("router.post('/progression/feature'"),
                            api.indexOf("doelLijst.push(regel);"));
    const sleutels = [...new Set([...route.matchAll(/regel\.([a-zA-Z]+) = /g)].map(m => m[1]))];
    assert.ok(sleutels.length >= 10, `te weinig velden gevonden (${sleutels.length}) — leest deze toets nog wel de route?`);
    for (const k of sleutels) {
      if (k === 'abMax') continue;                       // die wordt juist verwijderd
      const veld = anders[k] || k;
      assert.match(velden, new RegExp(`\\b${veld}:`),
        `de route bewaart \`${k}\` maar het kaartje leest hem niet terug — precies het gat van Alchemist Spells`);
    }
  });

  // **Twee knoppen, één lijst.** *+ Spell* maakte een benefit-regel (`geeft`,
  // met *waarmee je hem cast* en de acht voorwaarden erbij); *Spells uit de
  // tekst* vulde de oudere platte namenlijst `geeftSpreuk`. Dezelfde handeling
  // in twee vormen, met twee renderers en twee handlerparen — en de rijen van
  // de een misten wat de ander wél kon bewaren. Nu schrijven ze allebei in
  // `geeft`; `geeftSpreuk` wordt alleen nog gelezen, voor wat er al ligt.
  it('laat beide spell-knoppen in dezelfde lijst schrijven', () => {
    for (const naam of ['spreukRijErbij', 'spreukenUitTekst']) {
      const a = rv.indexOf(`  ${naam}() {`);
      assert.ok(a > 0, `${naam} staat er niet`);
      const blok = rv.slice(a, rv.indexOf('\n  },', a));
      assert.match(blok, /_edit\.geeft = /, `${naam} schrijft niet in de benefit-lijst`);
      assert.ok(!/_edit\.geeftSpreuk = /.test(blok),
        `${naam} vult nog de oude platte namenlijst — dan staan er weer twee soorten rij`);
    }
  });

  // En de bovengrens: gemeten, niet gekozen. *Expanded Spell List* komt op 25
  // regels zodra de spells uit zijn tabel benefit-regels worden, dus een cap
  // van 16 kapte er negen af — stil, en de opslagbeurt daarna legt dat vast.
  it('kapt een spreukentabel niet af', () => {
    const m = api.match(/_geeftUitBody = \(body\) =>[\s\S]*?slice\(0, (\d+)\)/);
    assert.ok(m, 'de bovengrens van de benefits staat er niet');
    assert.ok(Number(m[1]) >= 26, `de grens staat op ${m[1]}; de zwaarste feature heeft er 25 nodig`);
    const g = api.match(/Array\.isArray\(b\.geeftSpreuk\)[\s\S]*?filter\(Boolean\)\.slice\(0, (\d+)\)/);
    assert.ok(g, 'de oude namenlijst heeft geen leesbare bovengrens');
    assert.ok(Number(g[1]) >= 26, `de oude namenlijst kapt af op ${g[1]}`);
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
