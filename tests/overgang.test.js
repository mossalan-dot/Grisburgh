// **Binnenkomen, sluiten, wachten en kleine antwoorden (`public/js/overgang.js`).**
// Zelfde vraag als bij schuif.test.js: blijft er nooit iets hangen? Geen venster
// dat dicht hoort te zijn, geen dienst die op slot blijft, geen dicht oog.
const { describe, it, before, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const wacht = (ms) => new Promise(r => setTimeout(r, ms));
const stuk = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); return s.slice(i, s.indexOf(tot, i)); };

const klassen = (...begin) => { const s = new Set(begin); return { add: k => s.add(k), remove: k => s.delete(k), contains: k => s.has(k) }; };
const maakEl = (extra = {}) => {
  const el = { style: {}, dataset: {}, classList: klassen(), innerHTML: '', textContent: '', anims: [], querySelector: () => null,
    animate(frames, opties) { const a = { frames, opties, currentTime: 0, weg: false, cancel() { this.weg = true; } }; el.anims.push(a); return a; }, ...extra };
  return el;
};

let O;
before(async () => { O = await import('data:text/javascript;base64,' + Buffer.from(lees('js', 'overgang.js')).toString('base64')); });

describe('Een venster sluiten', () => {
  it('is weg na de beweging en ruimt dan pas op', async () => {
    const ov = maakEl(); let op = 0;
    O.dicht(ov, () => op++);
    assert.ok(ov.classList.contains('gaat-dicht'));
    assert.equal(op, 0);
    await wacht(O.DICHT + 40);
    assert.ok(!ov.classList.contains('gaat-dicht'));
    assert.equal(op, 1);
  });
  it('gooit niet leeg wat intussen opnieuw openging', async () => {
    const ov = maakEl(); let op = 0;
    O.dicht(ov, () => op++);
    ov.classList.add('active');
    await wacht(O.DICHT + 40);
    assert.equal(op, 0);
  });
  it('is in de opmaak alleen te zien zolang het niet open is, en vangt geen klik', () => {
    const css = lees('css', 'theme.css');
    const regels = css.match(/[^{}]*\.gaat-dicht[^{}]*\{[^}]*\}/g);
    assert.equal(regels.length, 2);
    for (const r of regels) assert.equal((r.match(/\.gaat-dicht/g) || []).length, (r.match(/\.gaat-dicht:not\(\.active\)/g) || []).length);
    assert.match(regels[0], /pointer-events: none/);
  });
  it('sluit niet dubbel als het al in zijn tegel gekrompen is', () => {
    const app = lees('js', 'app.js');
    assert.match(stuk(app, 'function closeModal(', '\n}'), /_closeModalNu\(true\)/);
    assert.match(stuk(app, 'function _closeModalNu(', '\n}'), /if \(!alKlein\) window\._overgang\?\.dicht/);
  });
});

describe('Een dienst laadt', () => {
  it('toont een lege ruimte bij binnenkomst, met een woord voor de schermlezer', () => {
    const el = maakEl();
    O.laden(el);
    assert.match(el.innerHTML, /data-wacht/);
    assert.match(el.innerHTML, /role="status">Laden</);
  });
  it('laat staan wat er stond, maar je kunt er even niet op klikken', () => {
    const scene = { dataset: {}, inert: false };
    const el = maakEl({ innerHTML: 'oud', querySelector: () => scene });
    O.laden(el);
    assert.equal(el.innerHTML, 'oud');
    assert.equal(scene.inert, true);
  });
  it('gaat bij elke dienst open, en alleen als je er nog niet was', () => {
    const f = stuk(lees('js', 'app.js'), 'function switchSection(', "\n  location.hash");
    const i = f.indexOf('_overgang?.binnen'), j = f.indexOf('state.activeSection = section');
    assert.ok(i > 0 && i < j, 'vóór de sectie wisselt');
    assert.match(f, /if \(state\.activeSection !== section\) \{\s*window\._overgang\?\.binnen\(window\.DIENST_VOLGORDE\.includes/);
  });
});

describe('Lege vormen', () => {
  const st = (role, characterId) => { globalThis.window = { app: { state: { role, characterId } } }; };
  afterEach(() => { delete globalThis.window; });
  const bak = () => maakEl({ querySelector(sel) { return this.innerHTML === 'ECHT' && sel ? {} : null; } });
  it('komen niet over iets heen wat er al staat', () => {
    st('dm'); const el = bak();
    assert.equal(O.wacht(el, 'leeg', '.x'), true);
    el.innerHTML = 'ECHT';
    assert.equal(O.wacht(el, 'leeg', '.x'), false);
    assert.equal(el.innerHTML, 'ECHT');
  });
  it('wissen wat een ander hier zag', () => {
    st('dm'); const el = bak(); O.wacht(el, 'leeg', '.x'); el.innerHTML = 'ECHT';
    st('player', 'pc1');
    assert.equal(O.wacht(el, 'leeg', '.x'), true);
    assert.equal(el.innerHTML, 'leeg');
  });
  it('worden nooit voor echte tegels aangezien', () => {
    for (const h of [O.skelet.tegels(3), O.skelet.deuren(3), O.skelet.regels(3)]) {
      assert.doesNotMatch(h, /cards-grid|data-sleutel|onclick/);
      assert.match(h, /role="status"/);
    }
  });
});

describe('Kleine antwoorden', () => {
  let eerder;
  beforeEach(() => { eerder = globalThis.document; globalThis.document = { createElement: () => maakEl({ remove() {}, setAttribute() {} }), body: { appendChild() {} } }; });
  afterEach(() => { globalThis.document = eerder; });
  it('het oog gaat altijd weer open, ook als de knop dezelfde bleef', () => {
    const svg = maakEl();
    const open = O.oog(() => ({ querySelector: () => svg }));
    assert.equal(svg.anims[0].opties.fill, 'forwards');
    open();
    assert.ok(svg.anims[0].weg, 'het dichte oog is losgelaten');
    assert.equal(svg.anims.at(-1).frames.at(-1).transform, 'none');
    assert.equal(svg.anims.at(-1).opties.fill, 'backwards');
  });
  it('het oog gaat ook open als bewaren mislukt', () => {
    const f = stuk(lees('js', 'render-campagne.js'), 'async function _zichtMetOog(', '\n}');
    assert.match(f, /finally \{ open\(\); \}/);
  });
  it('de ster gaat verder op het hertekende kaartje', async () => {
    let knop = maakEl();
    const na = O.ster(() => knop, true);
    assert.equal(knop.anims.length, 1);
    await wacht(40);
    knop = maakEl(); na();
    assert.ok(knop.anims[0].currentTime >= 30, 'niet opnieuw vanaf het begin');
  });
  it('de teller rolt omhoog en eindigt als gewoon getal; omlaag springt hij', async () => {
    const el = maakEl({ textContent: '2' });
    O.teller(el, 3);
    assert.match(el.innerHTML, /<i aria-hidden="true">2<\/i><b>3<\/b>/);
    await wacht(320);
    assert.equal(String(el.textContent), '3');
    O.teller(el, 5); O.teller(el, 1);
    await wacht(320);
    assert.equal(String(el.textContent), '1', 'de rol naar 5 komt niet alsnog');
  });
});
