// **Een regel én zijn bedrading.** `eisen.js` kent de regel en wordt los
// getoetst (`tests/eisen.test.js`); deze toets gaat erover dat het Heldenboek
// hem ook écht gebruikt. Dat onderscheid kostte eerder een uitrol: een toets
// op `fouten.isRuis` bleef groen terwijl de aanroeper er de verkeerde vlag in
// stopte.
//
// Wat hier bewaakt wordt: niemand leest het eisveld nog buiten `eisen.js` om
// (anders komt "Geen eis" stil terug als inhoud), en beide richtingen van de
// aansluit-afleiding — "welke feats passen bij deze class" en "bij welke
// classes hoort deze feat" — vragen dezelfde functie. Dat waren twee stukken
// code met elk hun eigen regex over het woord *armor*.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');

const RV = path.join(__dirname, '..', 'public', 'js', 'render-vaardigheden.js');
// Commentaar eerst weg: een toelichting noemt het veld waar hij over gaat, en
// dan telt die naam mee als lezer. Behoedzaam per regel, want een gulzige
// `/*…*/` heeft hier eerder 23% van een bestand opgegeten.
const kaal = (src) => src.split('\n').filter(r => !/^\s*\/\//.test(r)).join('\n');

describe('Het Heldenboek gebruikt de eisen-module', () => {
  const src = kaal(fs.readFileSync(RV, 'utf8'));

  it('importeert de module in plaats van de regel te herhalen', () => {
    assert.match(src, /import \{[^}]*eisenUit[^}]*\} from '\.\/eisen\.js\?v=\d+'/,
      'eisen.js wordt niet geïmporteerd');
  });

  it('leest het eisveld nergens buiten de module om', () => {
    // Twee plekken mogen het veld wél aanraken, en allebei om een andere
    // reden dan "de eis lezen":
    //  • `_eisUit` — dát is de lezer.
    //  • `_eisEditorHtml` — die **toont** de zin in een invoerveld zodat de DM
    //    hem kan bijschaven. Dat is weergeven, niet interpreteren; zonder deze
    //    uitzondering valt de zin niet meer te bewerken.
    const knip = (tekst, kop) => {
      const van = tekst.indexOf(kop);
      assert.ok(van > 0, `${kop} staat niet meer waar het stond`);
      const tot = tekst.indexOf('\n}', van) + 2;
      return tekst.slice(0, van) + tekst.slice(tot);
    };
    const buiten = knip(knip(src, 'function _eisUit'), 'function _eisEditorHtml');
    const los = [...buiten.matchAll(/String\(\s*(?:it|f|kop|k|e)\.vereist\b(?!Level)/g)].map(m => m[0]);
    assert.deepEqual(los, [], 'hier wordt het eisveld rechtstreeks als tekst gelezen');
  });

  it('laat beide richtingen van de afleiding dezelfde functie vragen', () => {
    // De oude regex mag niet terugkomen.
    assert.ok(!/_ARMOR_WOORDEN/.test(src), 'de armor-regex staat er weer in');
    const n = src.split('_klasseVoldoet(').length - 1;
    assert.ok(n >= 2, `_klasseVoldoet wordt ${n}× genoemd — definitie plus de afleiding verwacht`);
    // De dode kant (het blok op het classkaartje, in okt 2026 bewust
    // verwijderd) mag niet terugsluipen als tweede lezer van dezelfde vraag.
    assert.ok(!/_featBlokHtml|_featsVoorKlasse/.test(src), 'de dode afleiding staat er weer in');
  });

  it('rekent niets voor aan de DM', () => {
    // De DM kijkt naar de bibliotheek, niet naar één personage; een kruis bij
    // een feat die zíjn personage niet haalt zegt daar niets.
    const van = src.indexOf('function _eisStand');
    assert.ok(van > 0, '_eisStand staat niet meer waar het stond');
    const blok = src.slice(van, src.indexOf('\n}', van));
    assert.match(blok, /isDM\(\)/, '_eisStand kijkt niet of de kijker de DM is');
  });
});
