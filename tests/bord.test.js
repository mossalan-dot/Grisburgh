// Het missiebord (`public/js/bord.js`) en de trilling (`overgang.js`). Schuiven en zoomen: zie prikbord-kaarten.test.js.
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
