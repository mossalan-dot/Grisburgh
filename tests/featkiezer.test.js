// **De featkiezer was onbereikbaar, en niets leek stuk.**
//
// Op de tijdlijn van een speler staat op elk ASI-level een tegel met een blad
// *Jouw keuze*; daar kiest hij zijn feat. Welke tegels dat blad krijgen zegt
// `_isChoiceFeat`, en die leest de vlag `choice` of `_kind: 'shared'`.
//
// Bij de verbouwing naar tegels wordt uit elke progressieregel een nieuw
// object gebouwd, en dat object kreeg `kind: f._kind` — een andere spelling —
// en géén `choice`. Dus zei `_isChoiceFeat` nee over elke tegel, verscheen het
// blad nergens, en kon een speler op zijn tijdlijn geen feat meer kiezen. Geen
// foutmelding: een blad dat er niet is, ziet er precies zo uit als een feature
// zonder keuze.
//
// Daarom toetst dit allebei: de regel (leest hij alle drie de spellingen?) en
// het tegelobject (draagt het de vlag?). Een regel zonder zijn bedrading is
// hier eerder een uitrol kwijtgeraakt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const SRC = path.join(__dirname, '..', 'public', 'js', 'render-progressie.js');
const src = fs.readFileSync(SRC, 'utf8');
const kaal = src.split('\n').filter(r => !/^\s*\/\//.test(r)).join('\n');

function isChoiceFeat() {
  // De lijst met namen staat vlak boven de functie en hoort erbij; knip je
  // alleen de functie, dan valt hij in de `vm` over een naam die er niet is.
  let van = kaal.indexOf('const _KEUZEFEATURES');
  if (van < 0) van = kaal.indexOf('function _isChoiceFeat');
  assert.ok(van > 0, '_isChoiceFeat staat niet meer waar het stond');
  const fn = kaal.indexOf('function _isChoiceFeat', van);
  const blok = kaal.slice(van, kaal.indexOf('\n}', fn) + 2);
  const sandbox = {};
  vm.runInNewContext(blok + '\nthis.f = _isChoiceFeat;', sandbox);
  return sandbox.f;
}

describe('De featkiezer op de tijdlijn', () => {
  const isChoice = isChoiceFeat();

  it('herkent een keuzeregel in alle drie de spellingen', () => {
    assert.equal(isChoice({ choice: true }), true, 'een regel met choice');
    assert.equal(isChoice({ _kind: 'shared' }), true, 'een bijgeprikte ASI-regel');
    // Dit is de regressie: het tegelobject spelt het `kind`, zonder streepje.
    assert.equal(isChoice({ kind: 'shared' }), true, 'het tegelobject');
  });

  // **De campagne die haar classes zelf naliep.** Grisburgh heeft 58 eigen
  // ASI-regels in zijn classlijsten; die worden niet bijgeprikt en dragen de
  // vlag dus nooit. Zonder deze regel had juist die campagne geen featkiezer,
  // terwijl een verse campagne hem wél had.
  it('herkent een ASI-regel die de campagne zelf intikte, op naam', () => {
    assert.equal(isChoice({ name: 'Ability Score Improvement' }), true);
    assert.equal(isChoice({ name: 'ability score improvement' }), true, 'hoofdletters horen niet uit te maken');
    assert.equal(isChoice({ name: 'Epic Boon' }), true);
  });

  it('zegt nee over een gewone feature', () => {
    for (const f of [{}, { kind: 'class' }, { _kind: 'sub' }, { choice: false }, { kind: 'species' },
                     { name: 'Extra Attack' }, { name: 'Spellcasting' }]) {
      assert.equal(isChoice(f), false, JSON.stringify(f));
    }
  });

  // En de bedrading: het object dat de tegel krijgt moet de vlag dragen.
  // Zonder deze regel valt de hele kiezer stil zonder dat een toets op de
  // regel hierboven iets merkt.
  it('geeft het tegelobject de vlag mee', () => {
    assert.match(kaal, /const kiest = _isChoiceFeat\(f\)[\s\S]{0,1600}choice: kiest,/,
      'het tegelobject berekent `choice` niet uit de bronregel');
    // De bronregel draagt hem nog: als die lus `f` vervangt door het tegel-
    // object zelf is de berekening rond en zegt hij altijd hetzelfde.
    const van = kaal.indexOf('choice: kiest,');
    const rond = kaal.slice(Math.max(0, van - 700), van);
    assert.match(rond, /kind:\s*f\._kind/, 'de bronregel staat niet meer in bereik');
  });

  it('laat het blad Jouw keuze van die vlag afhangen', () => {
    assert.match(kaal, /_isChoiceFeat\(f\)\s*\|\|\s*_slotsVan\(f\)\.length\) bladen\.push\(\{ soort: 'keuze'/,
      'het keuzeblad hangt niet meer aan _isChoiceFeat');
  });
});
