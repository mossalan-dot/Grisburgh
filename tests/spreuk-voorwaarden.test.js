// **Wat een feat met een spreuk doet, naast hem geven.**
//
// Een spreukregel had één veld: de naam. Maar de tekst eromheen zegt bijna
// altijd meer — waarmee je hem cast (69 teksten), dat hij één keer per Long
// Rest zonder slot mag (36), zonder Material component (17), als Ritual (7).
// Dat kon je wél bij een *Option* kwijt en niet bij de spreuk zelf, en zo werd
// het ook gemeld.
//
// Vinkjes, geen vrij tekstveld: het is telkens dezelfde handvol zinnen, en een
// getypte zin valt niet te doorzoeken of na te rekenen.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Een spreuk als benefit draagt meer dan zijn naam', () => {
  it('heeft de modifier en de voorwaarden als velden', () => {
    const rv = lees('public/js/render-vaardigheden.js');
    assert.match(rv, /spreuk:\s+\{ velden: \['naam', 'cast', 'voorwaarden'\]/,
      'de spreukregel vraagt nog alleen een naam');
    assert.match(rv, /if \(f === 'cast'\) return kies\('cast', _CAST_OPTIES/,
      'de modifier is geen keuzelijst — of leent niet dezelfde lijst als de Option');
    assert.match(rv, /window\.vaardigheden\.voorwaarde\(/, 'er valt niets aan te vinken');
  });

  it('kent de acht voorwaarden die in de teksten staan', async () => {
    const G = await import('../public/js/geeft.js');
    const v = G.SPREUK_VOORWAARDEN.map(o => o.v);
    for (const x of ['geenslot', 'ritual', 'geenm', 'geens', 'geenv', 'onvoorbereid']) {
      assert.ok(v.includes(x), `${x} ontbreekt`);
    }
    assert.deepEqual(G.voorwaardenTekst(['ritual', 'geenm']),
      ['Mag als Ritual', 'Zonder Material component']);
    // Onzin levert geen regel op in plaats van een kale sleutel op het scherm.
    assert.deepEqual(G.voorwaardenTekst(['onzin']), []);
  });

  it('komt door de server heen, met een whitelist', () => {
    const api = lees('routes/api.js');
    assert.match(api, /const _SPREUK_VOORWAARDEN = \['geenslot', 'atwill', 'ritual', 'onvoorbereid',/,
      'de whitelist staat er niet');
    // De regel zelf draaien: een toets op alleen de toekenning blijft groen
    // als de `case` eromheen hem nooit bereikt.
    const van = api.indexOf('function _geeftDeelUitBody');
    const tot = api.indexOf('\nconst _geeftUitBody');
    const zand = {
      _GEEFT_SOORTEN: ['spreuk'], _GEEFT_TERUG: [], _GEEFT_USES_FORMULE: [],
      _BEWEGING_FORMULES: [], _EIS_AB: [], _GEEFT_PROF: [],
      _CAST_WAARDEN: ['keuze', 'wis', 'int'],
      _SPREUK_VOORWAARDEN: ['geenslot', 'atwill', 'ritual', 'onvoorbereid',
                            'geenm', 'geens', 'geenv', 'eigenlijst'],
    };
    vm.runInNewContext(api.slice(van, tot) + '\nthis.f = _geeftDeelUitBody;', zand);
    const uit = zand.f({ soort: 'spreuk', naam: 'Misty Step', cast: 'wis',
                         voorwaarden: ['ritual', 'onzin', 'ritual'] });
    assert.equal(uit.naam, 'Misty Step');
    assert.equal(uit.cast, 'wis', 'de modifier gaat verloren');
    assert.deepEqual(uit.voorwaarden, ['ritual'],
      'onzin glipt erdoor, of een dubbele blijft dubbel staan');
    // Zonder voorwaarden hoort het veld er niet te zijn in plaats van leeg.
    assert.equal(zand.f({ soort: 'spreuk', naam: 'X' }).voorwaarden, undefined);
  });

  it('heeft opmaak voor de vinkjes', () => {
    const css = lees('public/css/theme.css');
    for (const k of ['.vd-vink', '.vd-voorwaarden', '.vd-acties-blok', '.vd-actie-wat']) {
      assert.ok(css.includes(k), `${k} heeft geen opmaak — dan staat het als kale tekst`);
    }
  });
});

describe('De actiepil ligt niet meer onder de plaat', () => {
  it('staat op de tegel in een hoek, boven het beeld', () => {
    const css = lees('public/css/theme.css');
    const m = css.match(/\.vaardig-card\.tegel \.vaardig-card-acties \{([\s\S]*?)\}/);
    assert.ok(m, 'de tegelregel staat er niet');
    assert.match(m[1], /position: absolute/, 'hij staat nog in de flow');
    // `.tegel-img` is absoluut met z-index 1; alles eronder valt weg.
    const zi = Number((m[1].match(/z-index:\s*(\d+)/) || [])[1]);
    const imgZi = Number((css.match(/\.tegel-img \{[\s\S]*?z-index:\s*(\d+)/) || [])[1]);
    assert.ok(zi > imgZi, `z-index ${zi} ligt niet boven de plaat (${imgZi})`);
  });

  it('staat onderaan de stylesheet, anders wint de regel erboven', () => {
    const css = lees('public/css/theme.css');
    const basis = css.indexOf('.vaardig-card-acties {');
    const tegel = css.indexOf('.vaardig-card.tegel .vaardig-card-acties {');
    assert.ok(basis > 0 && tegel > basis,
      'de tegelregel staat vóór de basisregel — bij gelijke specificiteit wint de laatste');
  });
});
