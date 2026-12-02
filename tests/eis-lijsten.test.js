// **"Ik ben een class als prerequisite aan het zetten, maar zie een waslijst
// aan andere dingen met daarnaast een numeriek veld."**
//
// Twee dingen, en allebei stil.
//
//  1. `_all` is een lijst **features**, geen lijst classes. Een regel met
//     `soort: 'class'` heet "Reckless Attack" en hoort bij de class in `bron`.
//     De suggestielijst las `naam`, dus de eis *Class* bood featurenamen aan —
//     en elke keuze daaruit wijst naar een class die niet bestaat. Dat zie je
//     niet: een eis die nergens heen wijst wordt gewoon nooit gehaald.
//     Hetzelfde gold voor *Subclass* (`sub`) en *Species* (`bron`).
//  2. `min` betekent per soort iets anders — een ability score, een
//     personagelevel, het level ín een class. Bij het wisselen van soort reed
//     het getal mee, dus na een Strength 13-eis stond er "Fighter 13".
const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('node:vm');

const W = path.join(__dirname, '..');
const rv = () => fs.readFileSync(path.join(W, 'public/js/render-vaardigheden.js'), 'utf8');

// De lijstbouwer uit de module knippen en draaien op een nagebootste `_all`:
// een regex over de broncode zou niet zien wélke kolom hij leest.
function suggesties(all) {
  const s = rv();
  const van = s.indexOf('const _EIS_BRON = {');
  const tot = s.indexOf('function _eisDeelHtml');
  assert.ok(van > 0 && tot > van, 'het eisblok staat niet meer waar het stond');
  const zand = {
    _all: all, _bron: { prog: { classes: {} } },
    HARNASSEN: ['Light'], EIS_SOORTEN: [],
  };
  vm.runInNewContext(s.slice(van, tot) + '\nthis.f = _eisSuggesties;', zand);
  return zand.f;
}

const ALL = [
  { soort: 'class',    bron: 'Barbarian', naam: 'Reckless Attack' },
  { soort: 'class',    bron: 'Barbarian', naam: 'Rage' },
  { soort: 'class',    bron: 'Ranger',    naam: 'Relentless Hunter' },
  { soort: 'subclass', bron: 'Fighter', sub: 'Battle Master', naam: 'Combat Superiority' },
  { soort: 'species',  bron: 'Elf',       naam: 'Darkvision' },
  { soort: 'feat',     bron: 'Feats',     naam: 'Alert' },
  { soort: 'boon',     bron: 'Epic Boons', naam: 'Boon of Fate' },
  { soort: 'background', bron: 'Backgrounds', naam: 'Acolyte' },
];

describe('Een eis biedt de namen aan van het ding zelf', () => {
  const f = suggesties(ALL);

  it('geeft bij Class de classes, niet hun features', () => {
    assert.deepEqual(f('class'), ['Barbarian', 'Ranger']);
    // Precies wat er in beeld stond toen het gemeld werd.
    for (const fout of ['Reckless Attack', 'Rage', 'Relentless Hunter']) {
      assert.ok(!f('class').includes(fout), `${fout} is een feature, geen class`);
    }
  });

  it('geeft bij Subclass en Species hun eigen naam', () => {
    assert.deepEqual(f('subclass'), ['Battle Master']);
    assert.deepEqual(f('species'), ['Elf']);
  });

  it('houdt feat en background op hun eigen naam', () => {
    // Die zijn wél één ding, geen regel binnen iets anders.
    assert.deepEqual(f('feat'), ['Alert', 'Boon of Fate']);
    assert.deepEqual(f('background'), ['Acolyte']);
  });

  it('laat niets leegs in de lijst vallen', () => {
    const g = suggesties([{ soort: 'class', naam: 'Zwevend' }, ...ALL]);
    assert.ok(!g('class').includes(''), 'een regel zonder class levert een leeg item');
    assert.ok(!g('class').includes(undefined));
  });
});

describe('Een getal dat iets anders betekent, reist niet mee', () => {
  it('laat min vallen zodra de soort verandert', () => {
    assert.match(rv(), /if \(k === 'min' && oud\.soort !== soort\) continue;/,
      'min rijdt mee naar een soort waar het iets anders betekent');
  });

  it('geeft een class geen verzonnen level', () => {
    // "Fighter" zonder getal betekent "je bent een Fighter", en dat is wat de
    // meeste feats bedoelen. Een 1 erbij verzinnen zou een eis aanscherpen.
    const s = rv();
    const m = s.match(/if \(\(soort === 'ability' \|\| soort === 'level'\) && !nieuw\.min\)[^\n]*/);
    assert.ok(m, 'de standaardwaarden staan er niet meer');
    assert.ok(!/soort === 'class'/.test(m[0]), 'een class krijgt een verzonnen level');
  });
});
