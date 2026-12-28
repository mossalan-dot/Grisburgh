// De aanloop van de Druid: elk dier zijn gang, en wie meeloopt komt er altijd.
const { describe, it } = require('node:test');
const assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', 'js', f), 'utf8'), kaal = (f) => lees(f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = {}; vm.runInNewContext(`${kaal('sigil.js')}
const S = (() => { ${kaal('sporen.js')}\nreturn { AFDRUK }; })(); const L = (() => { ${kaal('looppas.js')}\nreturn { GANG, maakLoop, STAPPEN, RUIM }; })(); this.uit = { ...S, ...L };`, Object.assign(c, { window: {}, console }));
const { AFDRUK, GANG, maakLoop, STAPPEN, RUIM } = c.uit;
/** Loop tot je er bent; `kies(W, i)` geeft [kant, tijd na de vorige]. */
const loop = (soort, kies) => { const W = maakLoop(soort); let t = 0, i = 0; while (!W.klaar && i < 60) { const [k, dt] = kies(W, i); t += dt; W.stap(k, t); i++; } return { W, t, i }; };

describe('De looppas', () => {
  it('elke afdruk heeft een gang, en geen gang hoort nergens bij', () => assert.deepStrictEqual(Object.keys(GANG).sort(), Object.keys(AFDRUK).sort()));
  it('is met twee duimen bij te houden, en duurt nooit langer dan tien tellen', () => { for (const [k, g] of Object.entries(GANG)) { assert.ok(g.tel >= 200, k); const { t, i, W } = loop(k, (W) => [W.kant, W.tussen]); assert.strictEqual(i, STAPPEN, k); assert.strictEqual(W.zuiver, 1); assert.ok(t > 1800 && t < 10000, `${k}: ${t}`); for (const [kant, n] of g.rij) assert.ok([-1, 0, 1].includes(kant) && n >= 1); } });
  it('naast de maat kom je er ook, maar het duurt twee keer zo lang', () => { for (const f of [.4, 1.8]) { const { W, i } = loop('hond', (W) => [W.kant, W.tussen * f]); assert.ok(W.klaar); assert.strictEqual(i, 2 * STAPPEN - 1); } });
  it('een beetje te vroeg of te laat telt gewoon', () => { for (const f of [1 - RUIM + .02, 1 + RUIM - .02]) assert.strictEqual(loop('beer', (W) => [W.kant, W.tussen * f]).i, STAPPEN); });
  it('met de verkeerde poot kom je geen stap verder', () => { const W = maakLoop('kat'); assert.strictEqual(W.kant, -1); assert.strictEqual(W.stap(1, 0), 'mis'); assert.strictEqual(W.i, 0); assert.strictEqual(W.ver, 0); assert.strictEqual(W.stap(-1, 10), 'raak'); assert.strictEqual(W.kant, 1); });
  it('een kikker springt met alles tegelijk, dus elke kant is goed', () => { const { i } = loop('kikker', (W, i) => [i % 3 - 1, W.tussen]); assert.strictEqual(i, STAPPEN); });
  it('een paard galoppeert: drie stappen en dan zweven', () => { const W = maakLoop('hoef'), t = []; let nu = 0; for (let k = 0; k < 6; k++) { W.stap(W.kant, nu); t.push(Math.round(W.tussen / GANG.hoef.tel * 10) / 10); nu += W.tussen; } assert.deepStrictEqual(t, [1, 1, 2.4, 1, 1, 2.4]); });
  it('er verandert pas iets na het lopen, en wie zich bedenkt is niets kwijt', () => { const s = lees('veldboek.js'), w = s.slice(s.indexOf('const _word ='), s.indexOf('const _mens =')); assert.match(w, /if \(!rustig\(\) && !\(await loopMee\(.*\)\)\) return;/); assert.ok(w.indexOf('loopMee(') < w.indexOf('api.post(')); assert.doesNotMatch(lees('aanloop.js'), /api\./); });
  it('elk gebied heeft zijn eigen grond', () => { const om = lees('klassekracht.js'), blok = om.slice(om.indexOf('const OMGEVING = {'), om.indexOf('\n};', om.indexOf('const OMGEVING = {'))); const g = lees('aanloop.js'); const gr = g.slice(g.indexOf('const GROND = {'), g.indexOf('const T = 1024')); const ids = [...blok.matchAll(/^  (\w+):/gm)].map(m => m[1]); assert.strictEqual(ids.length, 11); for (const i of ids) assert.match(gr, new RegExp(`^  ${i}:`, 'm'), i); for (const w of new Set([...gr.matchAll(/wat: '(\w+)'/g)].map(m => m[1]))) if (w !== 'kei') assert.match(g, new RegExp(`^    ${w}: \\[`, 'm'), w); });
});
