// **Vier punten uit het nalopen van de feature-editor.**
//
//  1. Bij *+ Spell* moest je de naam intikken; dat wás zoeken en vinden.
//  2. Bij *+ Option → Spell* ontbraken de extra opties die een benefit wél
//     heeft (zonder slot, zonder Verbal component, als Ritual).
//  3. Bij *Uses* staat in de boeken "minimum of once" — 48 van de 50 teksten
//     met een modifier als aantal zeggen dat letterlijk — en dat stond nergens
//     in het formulier, terwijl de app wél altijd vloerde.
//  4. Een feature kan elk level iets laten wisselen zónder er iets bij te
//     geven (Replicate Magic Item). Dat hangt aan geen benefit.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const rv = () => lees('public/js/render-vaardigheden.js');

describe('Een spreuk zoek je op, ook na + Spell', () => {
  it('tekent het formulier opnieuw zodra de bibliotheek binnen is', () => {
    // Dit vulde één datalist (`vd-spreuk-dl`) van de oude losse spreukrij.
    // Sinds + Spell een gewone benefit maakt bouwt die rij haar eigen lijst
    // bij het tekenen — vóórdat de bibliotheek er is. Dan is er geen lijst.
    assert.match(rv(), /_spreukNamenLaden\(\)\.then\(l => \{ if \(l\?\.length && _edit\) _editorHerteken\(\); \}\);/,
      'de spreuklijst komt niet alsnog in de rij terecht');
    assert.ok(!/const dl = document\.getElementById\('vd-spreuk-dl'\)/.test(rv()),
      'het vult nog steeds dat ene oude lijstje');
  });

  it('laadt hem voor elke soort, niet alleen een feat', () => {
    // Een class feature geeft net zo goed een spreuk.
    const m = rv().match(/_editorOpen\(it\);[\s\S]{0,900}?_spreukNamenLaden/);
    assert.ok(m, 'de lijst wordt niet meer geladen bij het openen');
    assert.ok(!/if \(it\?\.soort === 'feat' \|\| it\?\.soort === 'boon'\) \{\s*\n\s*_spreukNamenLaden/.test(rv()),
      'hij laadt alleen nog bij een feat');
  });
});

describe('Een Option → Spell draagt dezelfde extra’s', () => {
  it('heeft de knop en de acht vinkjes', () => {
    const s = rv();
    assert.match(s, /window\.vaardigheden\.keuzeVoorwaardeToggle\(/, 'er valt niets open te klappen');
    assert.match(s, /keuzeVoorwaarde\(i, v, aan\)/, 'er valt niets aan te vinken');
    assert.match(s, /const _keuzeVwOpen = \(k, i\) => !!\(k\.voorwaarden \|\| \[\]\)\.length \|\| _keuzeVwOpenSet\.has\(i\);/,
      'een regel die al iets ingevuld heeft klapt niet vanzelf open');
  });

  it('bewaart ze, met dezelfde whitelist als een benefit', () => {
    const api = lees('routes/api.js');
    const m = api.match(/if \(soort === 'spell'\) \{[\s\S]*?\n  \}/);
    assert.ok(m, 'de spell-tak van _keuzeUit staat er niet');
    assert.match(m[0], /_SPREUK_VOORWAARDEN\.includes\(x\)/, 'onzin glipt erdoor');
    assert.match(m[0], /spell\.voorwaarden = \[\.\.\.new Set\(vw\)\]/, 'een dubbele blijft dubbel');
  });

  it('leest de vinkjes uit de stand en niet uit het formulier', () => {
    assert.match(rv(), /const vw = Array\.isArray\(was\.voorwaarden\) \? was\.voorwaarden : \[\];/,
      'ze worden bij de eerstvolgende hertekening gewist');
  });
});

describe('Uses heeft een ondergrens', () => {
  it('rekent met het minimum in plaats van er altijd één van te maken', async () => {
    const G = await import('../public/js/geeft.js');
    const laag = { level: 5, int: 8 };                 // Intelligence 8 → −1
    assert.equal(G.usesUit({ formule: 'mod', ab: 'int' }, laag), 1,
      '"minimum of once" is de standaard, want 48 van de 50 teksten zeggen dat');
    assert.equal(G.usesUit({ formule: 'mod', ab: 'int', min: 0 }, laag), 0,
      'de twee teksten zónder dat minimum kunnen het niet uitzetten');
    assert.equal(G.usesUit({ formule: 'mod', ab: 'int' }, { level: 5, int: 18 }), 4,
      'de ondergrens overschrijft een hogere uitkomst');
  });

  it('staat in de rij, alleen bij een formule', () => {
    const s = rv();
    // `opties` erbij op 9 dec 2026 — zie `tests/uses-keuze.test.js`.
    assert.match(s, /bron:\s+\{ velden: \['naam', 'formule', 'opties', 'bedrag', 'min', 'terug'\]/);
    assert.match(s, /if \(f === 'min'\) \{\s*\n\s*if \(!d\.formule\) return '';/,
      'een vast aantal krijgt ook een ondergrens-vakje');
  });

  it('bewaart alleen een afwijking', () => {
    // 1 is de standaard; die overal wegschrijven maakt elke regel groter
    // zonder iets te zeggen.
    assert.match(lees('routes/api.js'), /vloer >= 0 && vloer <= 20 && vloer !== 1\) uit\.min = vloer;/);
  });
});

describe('Een feature kan elk level om aandacht vragen', () => {
  // **Het vinkje is uit de editor** (20 dec 2026). Het was van de DM: zet het
  // aan en élke speler van die class krijgt de feature bij elke level-up onder
  // de aandacht. Sinds de spelerslaag hoort dat bij de speler zelf — hij zet
  // op zijn eigen kaart een herinnering met het moment *bij een nieuw level*,
  // en dan geldt hij voor hém.
  //
  // Het veld blijft in de data en in de route: wat er staat blijft werken.
  it('is geen vinkje meer in de editor, maar blijft wel bestaan', () => {
    assert.ok(!/id="vd-elklevel"/.test(rv()), 'het vinkje staat er weer');
    assert.match(lees('routes/api.js'), /if \(b\.elkLevel === true\) regel\.elkLevel = true; else delete regel\.elkLevel;/,
      'de server kan hem niet meer bewaren of weghalen');
  });

  it('noemt hem bij elke level-up', () => {
    assert.match(lees('public/js/render-progressie.js'),
      /if \(f\.elkLevel\) \{[\s\S]{0,320}verandert\.push/,
      'het venster zwijgt erover — en dan vergeet je het');
  });
});
