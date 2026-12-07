// **"Ik sla bij cantrip het aantal op als PB, sluit af en kom terug, en zie een
// vast aantal staan."**
//
// `_geeftDeelUitBody` bouwt een benefit vanaf nul op uit een vaste lijst
// velden — en `formule` stond niet in het rijtje voor *Uses*. De keuze ging
// dus de deur uit, kwam niet terug, en de rij viel bij het heropenen terug op
// zijn standaard (*Een vast aantal*, 1). Geen foutmelding: de route gaf netjes
// 200 terug.
//
// Juist de formule is de gewone vorm. Geteld over de 1970 vaardigheidsteksten:
// 85 zeggen "equal to your <Ability> modifier", 77 "your Proficiency Bonus",
// 25 je level — tegenover 54 met een vast getal.
//
// Deze toets draait de **regel zelf** in een `vm`, niet een regex over de
// broncode: een toets die alleen op `uit.formule = f` zoekt blijft groen als
// de `if` eromheen hem nooit bereikt.
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const W = path.join(__dirname, '..');
const api = () => fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');

function regel() {
  const s = api();
  const van = s.indexOf('function _geeftDeelUitBody');
  const tot = s.indexOf('\nconst _geeftUitBody');
  assert.ok(van > 0 && tot > van, '_geeftDeelUitBody staat niet meer waar het stond');
  const zand = {
    _GEEFT_SOORTEN: ['bron', 'ability', 'beweging'],
    _GEEFT_TERUG: ['lang', 'kort', 'kort-een', 'turn', 'dag'],
    _GEEFT_USES_FORMULE: ['pb', 'level', 'halflevel', 'mod'],
    _BEWEGING_FORMULES: ['speed', 'speed2'],
    _EIS_AB: ['str', 'dex', 'con', 'int', 'wis', 'cha'],
    _GEEFT_PROF: ['skill', 'tool', 'weapon', 'armor'],
  };
  vm.runInNewContext(s.slice(van, tot) + '\nthis.f = _geeftDeelUitBody;', zand);
  return zand.f;
}

describe('Uses: de formule overleeft het opslaan', () => {
  const f = regel();

  it('bewaart Proficiency Bonus', () => {
    const uit = f({ soort: 'bron', naam: 'Cantrip', formule: 'pb', terug: 'lang' });
    assert.equal(uit.formule, 'pb', 'de formule wordt weggegooid — PB wordt weer een vast aantal');
    assert.equal(uit.terug, 'lang');
  });

  it('bewaart de andere drie vormen ook', () => {
    for (const v of ['level', 'halflevel', 'mod']) {
      assert.equal(f({ soort: 'bron', naam: 'X', formule: v }).formule, v, `${v} gaat verloren`);
    }
  });

  it('vraagt bij een modifier wélke, en bewaart die', () => {
    const uit = f({ soort: 'bron', naam: 'X', formule: 'mod', ab: 'wis' });
    assert.equal(uit.ab, 'wis', 'zonder ability weet de app niet waar ze moet kijken');
    // Een verzonnen ability hoort er niet in te glippen.
    assert.equal(f({ soort: 'bron', naam: 'X', formule: 'mod', ab: 'zzz' }).ab, undefined);
  });

  it('houdt het vaste aantal voor wie geen formule koos', () => {
    assert.equal(f({ soort: 'bron', naam: 'X', bedrag: '2' }).bedrag, '2');
  });

  it('laat een formule en een getal niet naast elkaar staan', () => {
    // Ze sluiten elkaar uit: "2 × je Proficiency Bonus" is niet wat het
    // formulier aanbiedt, en het cijfervakje verdwijnt dan ook in beeld.
    const uit = f({ soort: 'bron', naam: 'X', formule: 'pb', bedrag: '2' });
    assert.equal(uit.bedrag, undefined, 'er blijft een getal naast de formule staan');
  });

  it('weigert een verzonnen formule in plaats van hem door te laten', () => {
    const uit = f({ soort: 'bron', naam: 'X', formule: 'onzin', bedrag: '3' });
    assert.equal(uit.formule, undefined);
    assert.equal(uit.bedrag, '3', 'dan valt hij terug op het getal dat er wél staat');
  });
});
