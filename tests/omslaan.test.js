const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const bron = lees('js', 'omslaan.js'), app = lees('js', 'app.js'), css = lees('css', 'theme.css');

// Een heel klein DOM: genoeg om te zien wat er wordt opgebouwd en opgeruimd.
function wereld({ rustig = false, staand = false } = {}) {
  const timers = [], log = [];
  class El {
    constructor(k = '') { this.className = k; this.kids = []; this.style = {}; this.attrs = {}; this.offsetLeft = this.offsetTop = 0; this.offsetWidth = this.offsetHeight = 100;
      this.classList = { add: (x) => { this.className += ' ' + x; }, remove: (x) => { this.className = this.className.split(' ').filter(y => y !== x).join(' '); } }; }
    append(...x) { x.forEach(k => { k.parentNode = this; this.kids.push(k); }); }
    remove() { this.parentNode.kids = this.parentNode.kids.filter(k => k !== this); }
    cloneNode() { const k = new El(this.className); k.attrs = { ...this.attrs }; k.tekst = this.tekst; k.kopie = true; return k; }
    setAttribute(a, b) { this.attrs[a] = b; } removeAttribute(a) { delete this.attrs[a]; }
    querySelectorAll() { return []; } querySelector() { return null; }
    animate(f, o) { log.push({ el: this, f, o }); return { cancel() {} }; }
    alle() { return [this, ...this.kids.flatMap(k => k.alle())]; }
  }
  const c = { document: { createElement: () => new El() }, window: { matchMedia: () => ({ matches: rustig }) },
    getComputedStyle: () => ({ flexDirection: staand ? 'column' : 'row' }), setTimeout: (f, t) => timers.push({ f, t }), requestAnimationFrame() {} };
  vm.runInNewContext(bron.replace(/export /g, '') + '\nthis.O = { slaOm, slaOpen, vellen };', c);
  const ov = new El('overlay'), boek = new El('sb-book'), links = new El('sb-page-left'), rechts = new El('sb-page-right');
  links.attrs.id = 'sb-page-left'; rechts.attrs.id = 'sb-page-right'; links.tekst = rechts.tekst = 'oud'; ov.append(boek); boek.append(links, rechts);
  let klaar = 0;
  const sla = (richting, aantal) => c.O.slaOm({ boek, links, rechts, richting, aantal, ververs: () => { links.tekst = rechts.tekst = 'nieuw'; }, klaar: () => klaar++ });
  const open = () => c.O.slaOpen({ boek, links, kaft: new El('sb-kaft'), klaar: () => klaar++ });
  return { O: c.O, ov, links, sla, open, timers, log, klaar: () => klaar };
}
const vind = (el, k) => el.alle().filter(x => x.className.split(' ').includes(k));

describe('Een bladzijde omslaan', () => {
  it('voorop de oude bladzijde, achterop de nieuwe, het echte boek is al om', () => {
    for (const [r, voor, achter] of [[1, 'sb-page-right', 'sb-page-left'], [-1, 'sb-page-left', 'sb-page-right']]) {
      const w = wereld(); w.sla(r);
      const [blad] = vind(w.ov, 'sb-omslag-blad'), [a, b] = blad.kids.map(k => k.kids[0]);
      assert.deepStrictEqual([a.className, a.tekst, b.className, b.tekst, w.links.tekst], [voor, 'oud', achter, 'nieuw', 'nieuw']);
      assert.strictEqual(vind(w.ov, 'sb-omslag-stil')[0].kids[0].tekst, 'oud');
      assert.match(w.log.find(l => l.el === blad).f[2].transform, r > 0 ? /rotateY\(-180deg\)/ : /rotateY\(180deg\)/);
    }
  });
  it('een kopie draagt geen id', () => {
    const w = wereld(); w.sla(1);
    assert.ok(w.ov.alle().filter(x => x.kopie).length >= 3);
    assert.ok(w.ov.alle().filter(x => x.kopie).every(x => !x.attrs.id));
  });
  it('ruimt op na de tijd, of meteen als je doortikt, en nooit twee keer', () => {
    const w = wereld(), af = w.sla(1);
    assert.strictEqual(vind(w.ov, 'sb-omslag').length, 1);
    af(); assert.strictEqual(vind(w.ov, 'sb-omslag').length, 0); w.timers[0].f(); assert.strictEqual(w.klaar(), 1);
  });
  it('met minder beweging wisselt hij gewoon', () => {
    const w = wereld({ rustig: true }); assert.strictEqual(w.sla(1), null);
    assert.strictEqual(w.links.tekst, 'nieuw'); assert.strictEqual(w.ov.kids.length, 1);
  });
  it('rechtop is het boek één vel', () => {
    const w = wereld({ staand: true }); w.sla(1);
    assert.strictEqual(vind(w.ov, 'sb-omslag-blad').length, 0); assert.strictEqual(vind(w.ov, 'sb-omslag-vel')[0].kids[0].tekst, 'oud');
    const v = wereld({ staand: true }); v.sla(-1);
    assert.deepStrictEqual(vind(v.ov, 'sb-omslag-vel').map(x => x.kids[0].tekst), ['oud', 'nieuw']);
  });
  it('de kaft slaat open met de linkerbladzijde aan zijn binnenkant, en laat niets achter', () => {
    const w = wereld(), af = w.open(), [blad] = vind(w.ov, 'sb-omslag-blad');
    assert.deepStrictEqual(blad.kids.map(k => k.kids[0].className), ['sb-kaft', 'sb-page-left']);
    assert.match(w.ov.className, /sb-bak--dicht/);
    af(); w.timers[0].f();
    assert.doesNotMatch(w.ov.className, /sb-bak--dicht/); assert.strictEqual(vind(w.ov, 'sb-omslag').length, 0); assert.strictEqual(w.klaar(), 1);
    const s = wereld({ staand: true }); s.open(); assert.strictEqual(vind(s.ov, 'sb-omslag-vel')[0].kids[0].className, 'sb-kaft');
    const r = wereld({ rustig: true }); assert.strictEqual(r.open(), null); assert.strictEqual(r.ov.kids.length, 1);
  });
  it('een sprong door het boek neemt hooguit drie bladen mee', () => {
    const { O } = wereld(); assert.deepStrictEqual([1, -1, 3, -4, 40].map(O.vellen), [1, 1, 2, 2, 3]);
  });
  it('het boek gebruikt hem: doortikken laat landen, de pijl kent zijn richting, vegen werkt', () => {
    const ga = app.slice(app.indexOf('window._sbGoTo = '), app.indexOf('//  JE KOMT TEKORT'));
    assert.match(ga, /_sbBlad\?\.\(\);[\s\S]*slaOm\(\{/);
    assert.match(ga, /- 1 \+ n\) % n, false, -1\)/); assert.match(ga, /\+ 1\) % n, false, 1\)/);
    assert.match(app, /_veegNavigatie\(document\.getElementById\('sb-book'\)/);
    assert.match(app, /id="sb-zijpaneel" data-geen-veeg/);
    assert.match(css, /\.sb-omslag-stil, \.sb-omslag-vel \{ isolation: isolate/);
  });
});
