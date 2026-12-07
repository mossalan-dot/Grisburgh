// **"Een class feature kan op meerdere levels iets geven."**
//
// Artificer Spellcasting leert een extra cantrip op level 10 en nog een op
// 14. Een feat kent dat niet — die krijg je in één keer — dus het veld stond
// er niet, en een keuze die pas op 10 hoort te komen stond al op level 1
// open. Geteld over de 1221 features met een beschrijving noemen er 85 een
// later level dan dat van de feature zelf.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');
const pc = require(path.join(W, 'lib/personage-concept.js'));

// Dezelfde vorm als het Artificer-geval uit de melding.
const PROG = { classes: { Artificer: { levels: {
  1: [{ name: 'Spellcasting',
        desc: 'You know two cantrips. You learn another at 10th level and another at 14th level.',
        keuze: [
          { soort: 'spell', aantal: 2, spellNiveau: '0' },
          { soort: 'spell', aantal: 1, spellNiveau: '0', level: 10, label: 'Cantrip 10' },
          { soort: 'spell', aantal: 1, spellNiveau: '0', level: 14, label: 'Cantrip 14' },
        ] }],
} } } };
const slots = (level) => pc.keuzeSlots({ klasse: 'Artificer', level }, PROG)
  .map(s => `${s.keuze.label || 'basis'}@${s.level}`);

describe('Een keuze komt pas op zijn eigen level', () => {
  it('houdt een latere keuze dicht', () => {
    assert.deepEqual(slots(1), ['basis@1'], 'de cantrip van level 10 staat al open');
    assert.deepEqual(slots(9), ['basis@1']);
  });

  it('opent hem zodra je er bent', () => {
    assert.deepEqual(slots(10), ['basis@1', 'Cantrip 10@10']);
    assert.deepEqual(slots(14), ['basis@1', 'Cantrip 10@10', 'Cantrip 14@14']);
  });

  it('telt het level ín die class, niet het personagelevel', () => {
    // Een personage van 14 met twee levels Artificer heeft die cantrip niet.
    const uit = pc.keuzeSlots(
      { klasse: 'Fighter', level: 14, multiKlasse: 'Artificer', multiKlasseLevel: 2 }, PROG);
    assert.deepEqual(uit.map(s => s.keuze.label || 'basis'), ['basis'],
      'de cantrip van level 10 komt al bij twee levels Artificer');
  });

  it('geeft het slot het level van de keuze, niet van de feature', () => {
    // Anders staat er "level 1" bij iets wat je op 10 krijgt.
    const s = pc.keuzeSlots({ klasse: 'Artificer', level: 14 }, PROG);
    assert.equal(s.find(x => x.keuze.label === 'Cantrip 14').level, 14);
  });
});

describe('Het veld staat in de editor en komt erdoor', () => {
  const rv = () => lees('public/js/render-vaardigheden.js');

  it('biedt de levels aan die de tekst zelf noemt', () => {
    // Dezelfde afleiding als de penningen op het kaartje: je kiest wat er
    // staat in plaats van het op te zoeken.
    assert.match(rv(), /function _niveauOpties\(\)/);
    assert.match(rv(), /_groeiUitTekst\(_edit\?\.desc \|\| '', eigen\)/,
      'de levels uit de tekst worden niet aangeboden');
    assert.match(rv(), /staat in de tekst/, 'ze zijn niet van de rest te onderscheiden');
  });

  it('laat het weg bij een feat', () => {
    // Een feat krijg je in één keer; "op welk level" is daar geen vraag, en
    // een veld dat niets kan doen is erger dan geen veld.
    assert.match(rv(), /const _toontNiveau = \(\) => !\['feat', 'boon'\]\.includes\(_edit\?\.soort\);/);
  });

  it('staat op een benefit én op een option', () => {
    const s = rv();
    const n = (s.match(/vd-rij-niveau/g) || []).length;
    assert.ok(n >= 2, `het veld staat maar ${n}× in de rij`);
    assert.match(s, /const lv = parseInt\(v\('level'\)\);/, 'de option leest het niet terug');
  });

  it('komt door de server heen, met een grens', () => {
    const api = lees('routes/api.js');
    // Twee keer uitgeschreven en niet in een helper: drie toetsen knippen
    // deze functies los en draaien ze in een vm, en een helper erbuiten
    // bestaat daar niet.
    assert.match(api, /if \(niveau >= 1 && niveau <= 20\) uit\.level = niveau;/,
      'de benefit raakt het kwijt, of kapt een verzonnen level niet af');
    assert.match(api, /const niveau = \(niveauRuw >= 1 && niveauRuw <= 20\) \? niveauRuw : 0;/,
      'de option kapt een verzonnen level niet af');
    assert.match(api, /\.\.\.\(niveau \? \{ level: niveau \} : \{\}\)/, 'de option raakt het kwijt');
  });

  it('heeft opmaak', () => {
    assert.match(lees('public/css/theme.css'), /\.vd-rij-niveau\s*\{/);
  });
});
