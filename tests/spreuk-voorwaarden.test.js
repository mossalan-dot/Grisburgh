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
    // **Achter één knop sinds 6 dec 2026.** Een spreukregel draagt een
    // casting ability en acht vinkjes; bij Mark of Detection (negen spreuken)
    // zou dat tweeënzeventig vinkjes op één formulier geven. Ze staan dicht,
    // en open zodra er iets in staat — zelfde afweging als bij `mits`.
    assert.match(rv, /spreuk:\s+\{ velden: \['naam', 'spreukextra'\]/,
      'de spreukregel vraagt nog alleen een naam');
    // De stand hangt sinds 13 dec 2026 aan een **sleutel** in plaats van aan de
    // index: dezelfde rij-renderer tekent nu ook de benefits van een vorm, en
    // die heeft geen index maar een adres (keuze, vorm, regel). Zonder dat
    // deelden alle vormen de stand van rij 0.
    assert.match(rv, /if \(f === 'spreukextra'\) \{[\s\S]{0,200}if \(!_spreukExtraAan\(d, _rijSleutel\(i, sub\)\)\) return '';/,
      'de extra velden staan altijd open');
    assert.match(rv, /const _rijSleutel = \(i, sub\) =>/, 'er is geen sleutel per rij');
    assert.match(rv, /const _spreukExtraAan = \(d, i\) =>\s*\n\s*!!d\.cast \|\| !!\(d\.voorwaarden \|\| \[\]\)\.length \|\| _spreukExtraOpen\.has\(i\)/,
      'een regel die al iets ingevuld heeft klapt niet vanzelf open');
    assert.match(rv, /kies\('cast', _CAST_OPTIES/,
      'de modifier is geen keuzelijst — of leent niet dezelfde lijst als de Option');
    // De handlernaam staat sinds 13 dec achter een ternary: dezelfde rij
    // tekent nu ook de benefits van een vorm, en die hebben hun eigen
    // handlers met een adres erin.
    assert.match(rv, /'variantVoorwaarde' : 'voorwaarde'/, 'er valt niets aan te vinken');
    assert.match(rv, /  voorwaarde\(/, 'de handler zelf bestaat niet meer');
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

// **"Op het dashboard staat dat een feat een spell geeft, maar dat werkt
// alleen voor zaken die +spell krijgen, niet +benefit→spell."**
//
// Er zijn twee knoppen die hetzelfde opleveren: *+ Spell* schrijft in
// `geeftSpreuk`, en *+ Benefit* van de soort *Spell* in `geeft[]`. Die tweede
// kwam erbij toen een spreuk ook een casting ability en voorwaarden kreeg —
// en `_spreukenVan`, de ene plek die de vraag "welke spreuken geeft dit?"
// beantwoordt, kende hem niet. Dus zei het kaartje niets, en viel de feat ook
// buiten de koppeling naar de classes op wiens lijst die spreuk staat.
describe('Een spreuk telt mee, langs welke knop hij ook binnenkwam', () => {
  const rv = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

  it('leest beide wegen in één helper', () => {
    const s = rv();
    assert.match(s, /const _spreukenUitGeeft = \(it\) =>/, 'de benefitroute wordt niet gelezen');
    assert.match(s, /d\?\.soort === 'spreuk' && String\(d\.naam \|\| ''\)\.trim\(\)/,
      'een spreukregel zonder naam telt mee, of de filter staat er niet');
    assert.match(s, /const eigen = \[\.\.\.new Set\(\[\.\.\.\(it\.geeftSpreuk \|\| \[\]\), \.\.\._spreukenUitGeeft\(it\)\]\)\];/,
      '_spreukenVan voegt de twee niet samen — of ontdubbelt niet');
  });

  it('telt die spreuk ook mee bij welke class de feat past', () => {
    assert.match(rv(), /const spreuken = \[\.\.\.new Set\(\[\.\.\.kop\.geeftSpreuk, \.\.\._spreukenUitGeeft\(it\)\]\)\];/,
      'de koppeling naar classes kijkt alleen naar geeftSpreuk');
  });

  it('zegt in de zin ook waarmee je hem cast en wat ervoor geldt', async () => {
    const G = await import('../public/js/geeft.js');
    assert.equal(G.deelTekst({ soort: 'spreuk', naam: 'Misty Step' }), 'de spreuk Misty Step');
    assert.equal(G.deelTekst({ soort: 'spreuk', naam: 'Misty Step', cast: 'con' }),
      'de spreuk Misty Step — cast met Constitution');
    assert.equal(G.deelTekst({ soort: 'spreuk', naam: 'Guidance', cast: 'keuze', voorwaarden: ['ritual'] }),
      'de spreuk Guidance — je kiest: Int, Wis of Cha, Mag als Ritual');
    // Onzin levert geen half zinnetje op.
    assert.equal(G.deelTekst({ soort: 'spreuk', naam: 'X', cast: 'onzin' }), 'de spreuk X');
  });
});

describe('Een spreukkeuze mag uit meer dan één school komen', () => {
  const rv = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

  it('toont de scholen als chips', () => {
    // Fey-Touched: "one level 1 spell from the Divination or Enchantment
    // school of magic" — zes features noemen er twee.
    const s = rv();
    assert.match(s, /const _spellSchoolUit = \(k\) => _lijstUit\(k\?\.spellSchool\);/);
    assert.match(s, /spellSchoolErbij\(i, naam, j = null\)/, 'er valt geen school bij te zetten');
    assert.match(s, /spellSchoolEraf\(i, naam, j = null\)/, 'een school valt er niet af te halen');
    assert.ok(!/sel\('spellSchool'/.test(s), 'het is nog één keuzelijst met één waarde');
  });

  it('komt als rij door de server, ontdubbeld', () => {
    const api = lees('routes/api.js');
    assert.match(api, /Array\.isArray\(rauw\.spellSchool\) \? rauw\.spellSchool : \[rauw\.spellSchool\]/,
      'de server houdt er één van, of leest een oude enkele waarde niet meer');
    assert.match(api, /spell\.spellSchool = \[\.\.\.new Set\(scholen\)\];/,
      'een dubbele school blijft dubbel staan');
  });
});

describe('De merken liggen niet onder de plaat', () => {
  // **Deze toets bewaakte de actiepil, en precies dezelfde fout kwam terug bij
  // de tags** (20 dec 2026): die stonden static met z-index auto, onder een
  // plaat die absoluut staat met z-index 3. In de DOM waren ze er wél — zo is
  // het ook bijna doorgeglipt. Sindsdien dragen de kost en de tags samen één
  // strook, en die strook heeft het anker; dan kan er geen derde pil bijkomen
  // die het opnieuw vergeet.
  it('staat op de tegel in een hoek, boven het beeld', () => {
    const css = lees('public/css/theme.css');
    const m = css.match(/\.vaardig-card\.tegel \.vaardig-merken \{([\s\S]*?)\}/);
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
