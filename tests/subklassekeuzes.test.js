// Waaruit een **subclass** je laat kiezen: de Arcane Shots van een Arcane
// Archer, de Maneuvers van een Battle Master. De regels staan in
// `public/js/klassekeuzes.js` en worden hier echt gedraaid, op de bronnen die
// de app meelevert.
const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const lees = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const json = (p) => JSON.parse(lees(p));

describe('Optiekaartjes van een subclass', () => {
  const prog = json('bronnen/class-progression.json'), { lijsten } = json('bronnen/klassekeuzes.json');
  let K;
  before(async () => { K = await import('data:text/javascript,' + encodeURIComponent(lees('public/js/klassekeuzes.js'))); });
  const van = (kaarten, sub) => kaarten.filter(x => x.sub === sub);

  it('legt de Arcane Shots bij de Arcane Archer, met de tekst uit de feature', () => {
    const shots = van(K.optieKaarten({ lijsten, prog }), 'Arcane Archer');
    assert.strictEqual(shots.length, 8);
    for (const s of shots) {
      assert.strictEqual(s.bron, 'Fighter');
      assert.ok(s.desc.length > 100 && !s.elders, `${s.naam} heeft geen tekst`);
      // Elke tekst stopt waar de volgende begint.
      assert.ok(!s.desc.includes('***'), `${s.naam} loopt door in de volgende`);
    }
    assert.match(shots.find(s => s.naam === 'Shadow Shot').desc, /^Your ammunition occludes[\s\S]*end of its next turn\.$/);
  });

  it('leest ook een kop met een level erin, en een kop op een eigen regel', () => {
    const alle = K.optieKaarten({ lijsten, prog });
    const hill = alle.find(x => x.naam === 'Hill Rune');
    assert.strictEqual(hill.level, 7);
    assert.match(hill.desc, /^This rune's magic/);
    assert.match(alle.find(x => x.naam === 'Careful Spell').desc, /^\*Cost: 1 Sorcery Point\*/);
  });

  it('laat het bij de naam als de tekst er niet mag staan', () => {
    const kaal = JSON.parse(JSON.stringify(prog));
    for (const l of Object.values(kaal.classes.Fighter.subclasses['Arcane Archer'].levels)) for (const f of l) f.desc = '';
    const shots = van(K.optieKaarten({ lijsten, prog: kaal }), 'Arcane Archer');
    assert.strictEqual(shots.length, 8);
    assert.ok(shots.every(s => s.elders && !s.desc));
  });

  it('toont niets van een subclass die er niet is of verborgen staat', () => {
    const zonder = JSON.parse(JSON.stringify(prog));
    delete zonder.classes.Fighter.subclasses['Arcane Archer'];
    delete zonder.classes.Sorcerer;
    const k = K.optieKaarten({ lijsten, prog: zonder });
    assert.strictEqual(van(k, 'Arcane Archer').length, 0);
    assert.ok(!k.some(x => x.bron === 'Sorcerer'));
    assert.ok(van(k, 'Battle Master').length === 20);
  });

  it('laat een eigen optie winnen van een gelijknamige, alleen op dezelfde plek', () => {
    const eigen = [
      { naam: 'seeking shot', klasse: 'fighter', subklasse: 'arcane archer', label: 'Arcane Shot Options', desc: 'Van ons.' },
      { naam: 'Parry', klasse: 'Fighter', label: 'Options', desc: 'Van de class.' },
    ];
    const k = K.optieKaarten({ lijsten, eigen, prog });
    const seek = k.filter(x => /^seeking shot$/i.test(x.naam));
    assert.strictEqual(seek.length, 1);
    assert.deepStrictEqual([seek[0].desc, seek[0].sub, seek[0].bron, seek[0].eigenKeuze], ['Van ons.', 'Arcane Archer', 'Fighter', true]);
    assert.strictEqual(k.filter(x => x.naam === 'Parry').length, 2, 'die van de Battle Master hoort te blijven staan');
  });
});

describe('Het Heldenboek en de opties van een subclass', () => {
  const rv = lees('public/js/render-vaardigheden.js');
  const knip = (van, tot) => { const a = rv.indexOf(van); assert.ok(a >= 0, van); return rv.slice(a, rv.indexOf(tot, a)); };

  it('toont ze pas als de subclass aangevinkt is', () => {
    assert.match(knip('function _filtered(', '\n}\n'), /!tokens\.length && it\.sub && !_subAan\.has\(it\.sub\)\) return false/);
  });
  it('houdt een lijst bij elkaar, in beide volgordes', () => {
    assert.strictEqual((knip('function _filtered(', '\n}\n').match(/lijstNr\(a\) - lijstNr\(b\)/g) || []).length, 2);
  });
  it('zet op level geen kop tussen elke feature van class en subclass', () => {
    assert.match(knip('function _paint()', 'const metKoppen'), /kopVan = \(it\) => \(it\.soort === 'keuzeoptie' \|\| opSectie \? _sectieVan\(it\) : ''\)/);
  });
  it('geeft het subclasskaartje de knop', () => {
    assert.match(knip('function _subklasseKaartHtml(', '\n}\n'), /_klassekeuzeKnoppen\(klasse, sub\)/);
  });
  it('vraagt in de editor om een subclass en stuurt hem mee', () => {
    assert.match(knip('  const toonSub ', ';'), /keuzeoptie/);
    assert.match(knip('  async bewaar() {', 'if (maaksel.houder)'), /subklasse: sub/);
  });
});
