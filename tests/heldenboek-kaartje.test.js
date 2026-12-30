// **Een kaartje in het Heldenboek lezen** — drie meldingen van 30 dec 2026.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
// Commentaar eruit: een toelichting nóémt de vorm waar hij over gaat, en dan
// telt die naam als "staat er" terwijl de code hem niet meer heeft. Dezelfde
// val als bij de bewaker op `req.session?.campaignId`.
const kaal = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('Een apostrof in een naam', () => {
  const vd = kaal(lees('public/js/render-vaardigheden.js'));

  it('wordt in een attribuut niet backslash-geëscaped', () => {
    // `escA` hoort in een `onclick`, waar hij een JS-string afsluit. In een
    // gewoon attribuut zet hij een backslash in de wáárde: de tegel heette
    // `Tinker\'s Magic` en `naar()` zocht `Tinker's Magic`. Geen treffer, geen
    // foutmelding, dode knoppen onder het kaartje.
    assert.ok(!/(?:data-[a-z-]+|title|alt|aria-label|value|placeholder)="\$\{escA\(/.test(vd),
      'escA staat in een gewoon attribuut; daar hoort esc()');
    assert.strictEqual((vd.match(/data-sleutel="\$\{esc\(it\.key\)\}"/g) || []).length, 2,
      'de sleutel op de tegel gaat niet door esc()');
  });

  it('sluit de JS-string in een handler wél af', () => {
    // De andere kant op: in een handler is `esc()` juist te weinig.
    assert.match(vd, /onclick="window\.vaardigheden\.naar\('\$\{escA\(it\.key\)\}'/,
      'de bladknop geeft de sleutel ongeëscapet aan JS door');
  });

  it('geldt voor élk bestand', () => {
    for (const f of fs.readdirSync(path.join(W, 'public/js')).filter(f => f.endsWith('.js'))) {
      const s = kaal(lees(`public/js/${f}`));
      assert.ok(!/(?:data-[a-z-]+|title|alt|aria-label|value|placeholder)="\$\{escA\(/.test(s),
        `${f} zet escA in een gewoon attribuut`);
    }
  });
});

describe('Het lexicon', () => {
  it('laat een [[naam]] met rust', () => {
    // Gemeld: in `[[Acid Splash]]` kreeg "Acid" een stippellijn, want dat is
    // ook een schadesoort. Twee onderstrepingen in één woord, waarvan er maar
    // één ergens heen gaat. Wat je aanwijst leg je niet uit.
    const app = lees('public/js/app.js');
    const blok = app.slice(app.indexOf('const _GLOSS_SKIP'), app.indexOf('_GLOSS_SKIP_TAGS'));
    for (const k of ['wikilink', 'wikilink-wacht', 'wikilink-unknown', 'wikilink-hidden']) {
      assert.ok(new RegExp(`'${k}'`).test(blok), `${k} wordt niet overgeslagen`);
    }
  });

  it('laat een kopje midden in een alinea met rust', () => {
    // De SRD zet een kopje als `***Charge Magic Item.***`, dus geen H-tag maar
    // <strong><em>. Daar stond een stippellijn onder "Charge".
    const app = lees('public/js/app.js');
    const tags = app.slice(app.indexOf('const _GLOSS_SKIP_TAGS'), app.indexOf(';', app.indexOf('const _GLOSS_SKIP_TAGS')));
    for (const t of ['STRONG', 'EM', 'B', 'I']) {
      assert.ok(new RegExp(`'${t}'`).test(tags), `${t} wordt niet overgeslagen`);
    }
    assert.match(app, /if \(_GLOSS_SKIP_TAGS\.has\(node\.tagName\)\) return;/,
      'de taglijst hangt nergens aan de wandeling');
    // En de overslaanlijst wordt ook echt gelezen bij het lopen.
    assert.match(app, /if \(_GLOSS_SKIP\.some\(c => node\.classList\.contains\(c\)\)\) return;/,
      'de lijst hangt nergens aan de wandeling');
  });
});

describe('Het beschrijvingsblad', () => {
  it('schuift in plaats van dood te lopen in een vervaging', () => {
    // Zo gemeld, op de Spellcasting van de Artificer: de tekst loste onderaan
    // op en je kon er niet bij — `overflow: hidden` plus een `mask-image`.
    const css = lees('public/css/theme.css');
    const blok = css.slice(css.indexOf('Het beschrijvingsblad schuift'));
    assert.match(blok, /\.tegel-vel-tekst \{[^}]*overflow-y: auto;/,
      'het blad schuift niet');
    // Beide vormen los, want "mask-image: none" zit óók in "-webkit-mask-image:
    // none" — een kanarie op alleen die tekst bleef daardoor zwijgen.
    const regel = blok.slice(blok.indexOf('.tegel-vel-tekst {'), blok.indexOf('}', blok.indexOf('.tegel-vel-tekst {')));
    assert.match(regel, /-webkit-mask-image: none;/, 'de webkit-vervaging staat er nog');
    assert.match(regel, /\n\s+mask-image: none;/, 'de vervaging dimt nog altijd de laatste regel');
    assert.ok(!/mask-image: linear-gradient/.test(regel), 'er staat nog een vervagende mask');
    // De schets is een tekening die past; een balk ernaast leest als een fout.
    assert.match(blok, /\[data-soort="schets"\] \.tegel-vel-tekst \{ overflow: hidden; \}/,
      'de schets krijgt een schuifbalk die nergens heen gaat');
    // En hij moet ná de basisregel staan, anders wint die op volgorde.
    assert.ok(css.indexOf('Het beschrijvingsblad schuift') > css.indexOf('.tegel-vel-tekst {'),
      'de nieuwe regel staat boven zijn basisregel en verliest');
  });
});
