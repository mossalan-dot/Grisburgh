const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const bronnen = require('../lib/bronnen');
const { KORT, BOEKEN } = require('../scripts/srd-2024/spells-nieuwe-boeken');
const { materiaalUit } = require('../lib/materiaal');

// De spells uit de nieuwere boeken: speelgegevens en een samenvatting in eigen woorden,
// nooit de tekst uit het boek.
const uit = (o) => bronnen.bronVoor('extra-spells', o).results.filter(s => Object.values(BOEKEN).includes(s.boek));
const vol = uit({ volledig: true });

describe('De spells uit de nieuwere boeken', () => {
  it('staan er alle 45 in, compleet, en niet dubbel', () => {
    assert.deepEqual(vol.map(s => s.name).sort(), Object.keys(KORT).sort()); assert.deepEqual(Object.values(BOEKEN).map(b => vol.filter(s => s.boek === b).length), [26, 18, 1]);
    for (const s of vol) for (const k of ['casting_time', 'range', 'duration']) assert.ok(s[k], `${s.name} ${k}`);
    for (const s of vol) { assert.ok(s.classes.length && s.components.length && s.school.name && s.level >= 1 && s.level <= 9, s.name); assert.equal(s.concentration, /^Concentration/.test(s.duration), s.name); assert.equal(s.kort, KORT[s.name][0]); }
    // Alleen classes die hier bestaan; de bron noemt ook die van andere spellen.
    const mag = new Set(['Artificer', 'Bard', 'Cleric', 'Druid', 'Paladin', 'Ranger', 'Sorcerer', 'Warlock', 'Wizard']);
    assert.deepEqual([...new Set(vol.flatMap(s => s.classes.map(c => c.name)))].filter(c => !mag.has(c)), []);
  });
  it('dragen geen boektekst, en zeggen dat ook in de beheercampagne', () => {
    for (const s of [...vol, ...uit({ volledig: false })]) { assert.deepEqual(s.desc, [], s.name); assert.equal(s._geenTekst, true, s.name); assert.ok(s.kort.length < 440, s.name); }
  });
  it('laten de tekst van de DM winnen', () => {
    const s = uit({ volledig: true, eigen: { detonate: { desc: ['Boem.'] } } }).find(x => x.index === 'detonate');
    assert.deepEqual([s.desc, s._geenTekst, s._eigen], [['Boem.'], undefined, true]);
  });
  it('kennen hun prijs en of het materiaal op gaat', () => {
    const m = (n) => ((s) => materiaalUit(s.components, s.material))(vol.find(s => s.name === n));
    assert.equal(m('Iron Body').verbruikt, true); assert.equal(m('Summon Plant').verbruikt, false); assert.ok(m('Summon Plant').waardeCl > 0);
  });
  it('wijzen naar het wezen dat ze oproepen, met cijfers', () => {
    const w = bronnen.lees('oproep-wezens').wezens;
    for (const [n, wie] of [['Battle Familiar', 'Battle Familiar'], ['Summon Dinosaur', 'Dinosaur Spirit'], ['Summon Plant', 'Plant Spirit'], ['Homunculus Servant', 'Homunculus Servant']]) {
      assert.equal(vol.find(s => s.name === n)._metgezel?.naam, wie); assert.ok(w.find(x => x.name === wie)?.statblock.hp, wie);
    }
  });
  it('tonen de samenvatting op alle drie de plekken, en alleen zonder tekst', () => {
    const v = lees('public', 'js', 'render-spreuken.js'), stuk = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, a); return s.slice(i, s.indexOf(b, i + a.length)); };
    assert.match(stuk(v, 'function _bladen(s)', '\n}\n'), /kortHtml\(s\)/); assert.match(stuk(v, 'function _detailHtml(s)', '\n}\n'), /\$\{kortHtml\(s\)\}/);
    const html = new Function('annot', 'esc', '_desc', `${stuk(v, 'export function kortHtml(s)', '\n}\n').replace('export ', '')}\n} return kortHtml;`)(x => x, x => x, s => (s.desc || []).join(''));
    assert.match(html(vol[0]), /In het kort/); assert.equal(html({ kort: 'x', desc: ['tekst'] }), ''); assert.equal(html({}), '');
    const a = lees('public', 'js', 'app.js'); assert.match(stuk(a, 'function _sbGeenTekstHtml(', '\n}\n'), /kortHtml/);
    // Ook zonder tekst horen Casting Time en Range er te staan: dus altijd opnieuw tekenen.
    assert.match(stuk(a, '_sbFetchDesc(spell).then(', '});'), /if \(_sbState\.idx === curIdx\) _sbRender\(\);/);
  });
});
