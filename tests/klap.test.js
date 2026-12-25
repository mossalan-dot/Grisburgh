const { describe, it, before } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');

// Wat je op het gevechtscanvas ziet als iemand geraakt wordt (klap.js), en wat
// de server daarover zegt tegen wie de cijfers niet mag zien. Het canvas zelf
// staat in geen DOM; daarom toetsen we de regels erachter.
const js  = (f) => fs.readFileSync(path.join(__dirname, '..', 'public/js', f), 'utf8');
const api = fs.readFileSync(path.join(__dirname, '..', 'routes/api.js'), 'utf8');
const canvas = js('combat-canvas.js');
const blok = (s, van, tot = '\n}\n') => { const a = s.indexOf(van); assert.ok(a >= 0, van); return s.slice(a, s.indexOf(tot, a) + tot.length); };

let K, dobbel = [];
before(() => {
  const ctx = { performance, inslag: (...a) => dobbel.push(a) };
  vm.runInNewContext(js('klap.js').replace(/^import .*$/m, '').replace(/export /g, '')
    + '\nthis.K = { gebeurtenissen, ernst, deining, naijl, balkOpruimen, teken, DUUR };', ctx);
  K = ctx.K;
});
const frac = (c) => (c.hp === undefined ? c.hpPct / 100 : Math.max(0, c.hp) / c.maxHp);
const echt = (hp, x = {}) => ({ id: 'a', hp, maxHp: 40, ...x });
const vaag = (hpPct, x = {}) => ({ id: 'a', hpPct, ...x });
const kijk = (oud, nieuw, gezien = new Map()) =>
  JSON.parse(JSON.stringify(K.gebeurtenissen({ combatants: [oud] }, { combatants: [nieuw] }, frac, gezien)));

describe('Wat er gebeurde', () => {
  it('schade, genezing, en niets', () => {
    assert.deepStrictEqual(kijk(echt(40), echt(30)), [{ id: 'a', soort: 'klap', delta: -10, deel: 0.25, type: null, val: false }]);
    assert.strictEqual(kijk(echt(10), echt(30))[0].soort, 'genees');
    assert.deepStrictEqual(kijk(echt(30), echt(30)), []);
  });
  it('alleen wie nog stond kan vallen', () => {
    assert.strictEqual(kijk(echt(4), echt(0))[0].val, true);
    assert.strictEqual(kijk(vaag(10), vaag(0))[0].val, true);
    assert.deepStrictEqual(kijk(echt(0), echt(0)), []);
  });
  it('Temporary HP die eraf gaat is een schild, geen wond', () => {
    assert.deepStrictEqual(kijk(echt(40, { tempHp: 9 }), echt(40, { tempHp: 2 })), [{ id: 'a', soort: 'schild', delta: -7, deel: 0, type: null, val: false }]);
    assert.strictEqual(kijk(echt(40, { tempHp: 2 }), echt(35, { tempHp: 0 }))[0].soort, 'klap');
  });
  it('een vage deelnemer krijgt nooit een getal', () => {
    for (const e of [...kijk(vaag(90), vaag(40)), ...kijk(vaag(40), vaag(90)), ...kijk(vaag(90), vaag(90, { geraakt: { nr: 1 } }))]) assert.strictEqual(e.delta, null);
    assert.match(blok(canvas, 'function _draw() {'), /if \(evt\.delta\) _drawHitNumber/);
  });
  it('een klap die de balk niet verzet zie je door de melding van de server, één keer', () => {
    const gezien = new Map(), na = vaag(100, { geraakt: { nr: 7 } });
    assert.strictEqual(kijk(vaag(100), na, gezien)[0].soort, 'klap');
    assert.deepStrictEqual(kijk(na, na, gezien), [], 'hetzelfde gevecht opnieuw openen speelt niets af');
  });
  it('de DM ziet hem niet dubbel: bij exacte cijfers beslist het getal', () => {
    assert.deepStrictEqual(kijk(echt(30), echt(30, { geraakt: { nr: 7 } })), []);
    assert.strictEqual(kijk(echt(40), echt(30, { geraakt: { nr: 8, type: 'fire' } }))[0].type, 'fire');
  });
});

describe('Hoe het beweegt', () => {
  it('een token is binnen een halve tel terug, en deinst van zijn tegenstander af', () => {
    assert.ok(K.deining(0.08, 1).uit > 0.2);
    for (const t of [-1, 0, 0.61, 5]) assert.ok(Math.abs(K.deining(t, 1).uit) < 1e-9, String(t));
    assert.ok(K.deining(0.1, K.ernst(0.02)).uit < K.deining(0.1, K.ernst(0.5)).uit);
    assert.ok(K.ernst(0) > 0 && K.ernst(9) === 1);
  });
  it('de hap uit de balk blijft staan en loopt dan leeg', () => {
    assert.strictEqual(K.naijl('x', 1, 0), 1, 'openen is geen gebeurtenis');
    assert.strictEqual(K.naijl('x', 0.4, 1000), 1);
    assert.strictEqual(K.naijl('x', 0.4, 1200), 1);
    const half = K.naijl('x', 0.4, 1500); assert.ok(half < 1 && half > 0.4);
    assert.strictEqual(K.naijl('x', 0.4, 2000), 0.4);
    K.balkOpruimen(new Set()); assert.strictEqual(K.naijl('x', 0.9, 2001), 0.9);
  });
  it('het schadetype gaat naar de dobbeleffecten, en alleen als het bekend is', () => {
    const c = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
    K.teken(c, { soort: 'klap', kracht: 1, rx: 1, ry: 0 }, 0, 0, 10, 0.1); assert.strictEqual(dobbel.length, 0);
    K.teken(c, { soort: 'klap', type: 'Fire', kracht: 1, rx: 1, ry: 0 }, 0, 0, 10, 0.1); assert.strictEqual(dobbel[0][0], 'Fire');
    assert.match(blok(js('dobbel-effect.js'), 'export function inslag('), /toLowerCase\(\)/, 'de regel zegt Fire, de tabel fire');
  });
  it('op het canvas: vallen vóór het eindscherm, en de klikplek blijft staan', () => {
    const d = blok(canvas, 'function _draw() {');
    assert.match(d, /!_isUit\(c\) \|\| _valt\(c, now\)/);
    assert.match(d, /_combat\.winner && !monsters\.some\(_isUit\)/);
    assert.match(blok(canvas, 'function _drawCombatant('), /_positions\[c\.id\] = \{ cx, cy, r: AVTR_R \}/);
    assert.match(d, /if \(!_rustig\?\.matches\) klap\.teken/);
  });
});

describe('Wat de server erover zegt', () => {
  const M = () => { const c = {}; vm.runInNewContext(blok(api, 'const _hpVorige = new Map();') + '\nthis.f = _metGeraakt;', c); return (...a) => JSON.parse(JSON.stringify(c.f(...a))).combatants; };
  it('alleen wie iets verloor krijgt een volgnummer, zonder getal', () => {
    const f = M(), g = (...hp) => ({ combatants: hp.map((h, i) => ({ id: 'c' + i, hp: h, tempHp: 0 })) });
    assert.ok(f('x', g(200, 10)).every(c => !c.geraakt), 'het eerste bericht is geen klap');
    const [reus, goblin] = f('x', g(192, 10));
    assert.deepStrictEqual(Object.keys(reus.geraakt), ['nr']); assert.ok(!goblin.geraakt);
    assert.ok(!f('x', g(200, 10))[0].geraakt, 'genezen');
    assert.ok(!f('y', g(1, 1))[0].geraakt, 'een andere campagne heeft haar eigen stand');
    assert.strictEqual(f('x', g(150, 10), 'fire')[0].geraakt.type, 'fire');
  });
  it('een oud nummer dat via de DM terugkomt gaat niet opnieuw mee', () => {
    const f = M(); f('x', { combatants: [{ id: 'a', hp: 5 }] });
    assert.ok(!f('x', { combatants: [{ id: 'a', hp: 5, geraakt: { nr: 3 } }] })[0].geraakt);
  });
  it('het hangt aan het ene verzendpunt', () => {
    assert.match(blok(api, 'function _zendCombat('), /combat = _metGeraakt\(cid, combat, schadeType\)/);
    assert.match(api, /_zendCombat\(req, combat, \{ schadeType: [^}]*regel\.schade\?\.type \}\)/);
  });
});
