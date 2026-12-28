// Het missiebord, de wereldkaart en de relatiemap (`public/js/bord.js`), en de trilling (`overgang.js`).
const { describe, it, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const laad = (f) => import('data:text/javascript;base64,' + Buffer.from(lees('js', f)).toString('base64'));
const stuk = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); return s.slice(i, s.indexOf(tot, i + van.length)); };
let B, O;
before(async () => { B = await laad('bord.js'); O = await laad('overgang.js'); });

const bord = (kaarten, { breed = 900, kolom = 'actief' } = {}) => {
  const el = kaarten.map(([id, x, y, k]) => ({ dataset: { qid: id }, anims: [], getBoundingClientRect: () => ({ left: 10 + x, top: 20 + y, width: 120 }), closest: () => ({ dataset: { status: k } }),
    animate(frames, o) { const a = { frames, o, currentTime: 0 }; this.anims.push(a); return a; } }));
  return { el, dataset: { kolom }, getBoundingClientRect: () => ({ left: 10, top: 20, width: breed }), querySelectorAll: () => el };
};
describe('Het missiebord', () => {
  beforeEach(() => { B.hang(bord([], { breed: 1 })); });
  it('laat een verhangen missie vliegen, en schuift de rest op', () => {
    B.hang(bord([['a', 0, 0, 'actief'], ['b', 0, 90, 'actief'], ['c', 300, 0, 'voltooid']]));
    const n = bord([['b', 0, 0, 'actief'], ['a', 300, 0, 'voltooid'], ['c', 300, 90, 'voltooid']]); B.hang(n);
    const [b, a, c] = n.el.map(k => k.anims[0]); assert.equal(a.frames[0].translate, '-300px 0px'); assert.ok(a.frames.some(f => /-?\d/.test(f.rotate) && f.rotate !== '0deg'), 'hij schommelt aan zijn punaise');
    assert.equal(b.frames.length, 2); assert.equal(b.frames[0].translate, '0px 90px'); assert.ok(c.o.duration < a.o.duration);
  });
  it('beweegt niet bij het openen, een ander formaat of een andere kolom op je telefoon', () => {
    const l = [['a', 0, 0, 'actief']], m = [['a', 40, 0, 'actief']], stil = (...x) => { const n = bord(...x); B.hang(n); assert.equal(n.el[0].anims.length, 0); };
    stil(l); stil(m, { breed: 600 }); stil(l, { breed: 600, kolom: 'voltooid' }); stil(l, { breed: 600, kolom: 'voltooid' });
  });
  it('pakt de vlucht op als het bord intussen opnieuw getekend wordt', async () => {
    B.hang(bord([['a', 0, 0, 'actief']])); B.hang(bord([['a', 300, 0, 'voltooid']])); await new Promise(r => setTimeout(r, 60));
    const n = bord([['a', 300, 0, 'voltooid']]); B.hang(n); assert.equal(n.el[0].anims.length, 1); assert.ok(n.el[0].anims[0].currentTime >= 50);
    await new Promise(r => setTimeout(r, 480)); const z = bord([['a', 300, 0, 'voltooid']]); B.hang(z); assert.equal(z.el[0].anims.length, 0);
  });
  it('wordt aangeroepen na elke tekening van het bord', () => {
    const f = stuk(lees('js', 'render-archief.js'), 'async function _renderPrikbord(', '\nasync function _openQuestModal'); assert.ok(f.indexOf('window._bord?.hang(') > f.indexOf('bodyEl.innerHTML = `'));
  });
});
describe('De wereldkaart', () => {
  const doek = (rects) => { let i = 0; const speld = { anims: [], animate(f) { this.anims.push(f); return { cancel() {} }; } }; return { speld, style: { transform: 'translate(5px, 6px)' }, anims: [], getBoundingClientRect: () => rects[i++], querySelectorAll: () => [speld], animate(f) { const a = { f, weg: false, cancel() { this.weg = true; } }; this.anims.push(a); return a; } }; };
  it('begint waar hij was, eindigt op zijn plek en houdt de spelden even groot', () => {
    const d = doek([{ left: 100, top: 100, width: 200, height: 100 }, { left: 0, top: 50, width: 400, height: 200 }]); let gedaan = 0; B.zoomNaar(d, () => gedaan++);
    assert.equal(gedaan, 1); assert.equal(d.anims[0].f[0].transform, 'translate(0px, 0px) translate(5px, 6px) scale(0.5)'); assert.equal(d.anims[0].f[1].transform, 'translate(5px, 6px) scale(1)'); assert.equal(d.speld.anims[0][0].scale, 2); assert.equal(d.speld.anims[0].at(-1).scale, 1);
    B.stopZoom(); assert.ok(d.anims[0].weg);
  });
  it('doet zijn werk ook als er niets te bewegen valt', () => { let n = 0; B.zoomNaar(null, () => n++); const r = { left: 0, top: 0, width: 100, height: 100 }, d = doek([r, r]); B.zoomNaar(d, () => n++); assert.equal(n, 2); assert.equal(d.anims.length, 0); });
  it('laat het wiel met rust, en de knoppen lopen', () => {
    const k = lees('js', 'render-kaart.js'), wiel = stuk(k, "addEventListener('wheel'", 'passive: false'); assert.match(wiel, /stopZoom/); assert.doesNotMatch(wiel, /_vloeiend/);
    for (const id of ['map-zoom-in', 'map-zoom-out', 'map-zoom-fit']) assert.match(stuk(k, `getElementById('${id}')?.addEventListener`, '\n  });'), /_vloeiend\(/, id);
  });
});
describe('De relatiemap', () => {
  it('reist van raam naar raam, en jij wint als je zelf sleept', () => {
    assert.deepEqual(B.raam({ x: 0, y: 0, w: 100, h: 50 }, { x: 10, y: 20, w: 200, h: 100 }, .5), { x: 5, y: 10, w: 150, h: 75 });
    let raf = null; globalThis.requestAnimationFrame = (f) => { raf = f; }; const l = []; B.reis({ x: 0, y: 0, w: 1, h: 1 }, { x: 9, y: 0, w: 1, h: 1 }, v => l.push(v.x)); raf(); assert.equal(l.length, 1); assert.ok(l[0] < 9); B.stopReis(); raf(); assert.equal(l.length, 1); delete globalThis.requestAnimationFrame;
    B.reis({}, { x: 7 }, v => l.push(v.x)); assert.equal(l.at(-1), 7);
    const r = lees('js', 'render-relatiemap.js'); for (const f of ['_onSvgWheel', '_onSvgMouseDown', '_onSvgTouchStart', '_onNodeMouseDown']) assert.match(stuk(r, `function ${f}(e) {`, '\n}'), /stopReis/, f);
  });
});
describe('Trillen', () => {
  it('doet het bij grote momenten, en zwijgt waar het niet kan of niet mag', () => {
    const eigen = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), l = []; const zet = (v) => Object.defineProperty(globalThis, 'navigator', { value: v, configurable: true });
    zet({ vibrate: (p) => { l.push(p); return true; } }); assert.equal(O.tril('twintig'), true); assert.equal(O.tril('bestaatniet'), false); assert.equal(l.length, 1);
    globalThis.matchMedia = () => ({ matches: true }); assert.equal(O.tril('twintig'), false); delete globalThis.matchMedia; zet({}); assert.equal(O.tril('een'), false); Object.defineProperty(globalThis, 'navigator', eigen);
    for (const p of Object.values(O.TRIL)) assert.ok(p.reduce((a, b) => a + b) < 700);
  });
  it('vraagt alleen om trillingen die bestaan', () => {
    const alles = ['app.js', 'dm-panel.js'].map(f => lees('js', f)).join(''), l = [...alles.matchAll(/_overgang\?\.tril\(([^;]*)\);/g)].flatMap(m => [...m[1].matchAll(/'(\w+)'/g)].map(x => x[1])); assert.deepEqual([...new Set(l)].sort(), Object.keys(O.TRIL).sort());
    assert.match(stuk(lees('js', 'dm-panel.js'), 'const _aanZet =', "toggle('co-mijn-beurt'"), /!overlay\.classList\.contains\('co-mijn-beurt'\)/, 'één keer per beurt, niet bij elke hertekening');
  });
});
describe('De glans op een kaartje', () => {
  it('schuift met translate, zodat de browser de pagina niet steeds opnieuw uitrekent', () => { const k = stuk(lees('css', 'theme.css'), '@keyframes card-sheen {', '\n}'); assert.match(k, /translate:/); assert.doesNotMatch(k, /left:/); });
});
