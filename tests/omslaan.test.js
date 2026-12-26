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
      this.classList = { contains: (x) => this.className.split(' ').includes(x), add: (x) => { this.className += ' ' + x; }, remove: (x) => { this.className = this.className.split(' ').filter(y => y !== x).join(' '); } }; }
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
  vm.runInNewContext(bron.replace(/export /g, '') + '\nthis.O = { slaOm, slaOpen, vellen, hoek };', c);
  const ov = new El('overlay'), boek = new El('sb-book'), links = new El('sb-page-left'), rechts = new El('sb-page-right');
  links.attrs.id = 'sb-page-left'; rechts.attrs.id = 'sb-page-right'; links.tekst = rechts.tekst = 'oud'; ov.append(boek); boek.append(links, rechts, new El('sb-hoek sb-hoek--prev'), new El('sb-hoek sb-hoek--next'));
  boek.querySelector = (q) => boek.kids.find(k => k.className.split(' ').includes(q.split('.').pop())) || null;
  let klaar = 0;
  const sla = (richting, aantal) => c.O.slaOm({ boek, links, rechts, richting, aantal, ververs: () => { links.tekst = rechts.tekst = 'nieuw'; }, klaar: () => klaar++ });
  const open = () => c.O.slaOpen({ boek, links, kaft: new El('sb-kaft'), klaar: () => klaar++ });
  return { O: c.O, ov, links, sla, open, timers, log, klaar: () => klaar };
}
const vind = (el, k) => el.alle().filter(x => x.className.split(' ').includes(k));

describe('Een bladzijde omslaan', () => {
  // De tekst op de voor- of achterkant van elke strook, van de rug naar buiten.
  const op = (blad, k) => vind(blad, 'sb-omslag-strook').map(x => x.kids[k].kids[0]);
  it('voorop de oude bladzijde, achterop de nieuwe, het echte boek is al om', () => {
    for (const [r, voor, achter] of [[1, 'sb-page-right', 'sb-page-left'], [-1, 'sb-page-left', 'sb-page-right']]) {
      const w = wereld(); w.sla(r);
      const bladen = vind(w.ov, 'sb-omslag-blad'); assert.strictEqual(bladen.length, 1);
      for (const d of op(bladen[0], 0)) assert.deepStrictEqual([d.kids[0].className, d.kids[0].tekst], [voor, 'oud']);
      for (const d of op(bladen[0], 1)) assert.deepStrictEqual([d.kids[0].className, d.kids[0].tekst], [achter, 'nieuw']);
      assert.strictEqual(w.links.tekst, 'nieuw');
      assert.strictEqual(vind(w.ov, 'sb-omslag-stil')[0].kids[0].tekst, 'oud');
      const rug = w.log.find(l => l.el === vind(bladen[0], 'sb-omslag-strook')[0]).f;
      assert.match(rug[0].transform, /rotateY\(-?0\.00deg\)/); assert.match(rug.at(-1).transform, r > 0 ? /rotateY\(-180\.00deg\)/ : /rotateY\(180\.00deg\)/);
    }
  });
  it('de stroken vormen samen precies één bladzijde, op hele pixels', () => {
    for (const r of [1, -1]) {
      const w = wereld(); w.sla(r);
      for (const k of [0, 1]) {
        const stroken = vind(w.ov, 'sb-omslag-strook'), px = (v) => parseFloat(v);
        const repen = stroken.map(x => [0 - px(x.kids[k].kids[0].style.left), px(x.style.width)]).sort((a, b) => a[0] - b[0]);
        let tot = 0; for (const [van, breed] of repen) { assert.strictEqual(van, tot); assert.ok(Number.isInteger(breed)); tot += breed; }
        assert.strictEqual(tot, 50);
        // Vooraan ligt de reep bij de rug het dichtst bij de rug, achterop gespiegeld.
        assert.strictEqual(0 - px(stroken[0].kids[k].kids[0].style.left) === 0, (r > 0) === (k === 0));
      }
    }
  });
  it('de buitenrand gaat voorop bij het optillen en komt als laatste neer, en zakt nooit door het boek', () => {
    const { O } = wereld();
    assert.ok(O.hoek(.25, 1, 180) > O.hoek(.25, 0, 180)); assert.ok(O.hoek(.75, 1, 180) < O.hoek(.75, 0, 180));
    for (const u of [0, .5, 1]) for (const tot of [118, 180]) {
      assert.ok(Math.abs(O.hoek(0, u, tot)) < 1e-9 && Math.abs(O.hoek(1, u, tot) - tot) < 1e-9);
      for (let t = 0; t <= 1; t += .02) assert.ok(O.hoek(t, u, tot) > -1e-9 && O.hoek(t, u, tot) < 180.001);
    }
  });
  it('het hele boek terug: negen bladen, alleen het eerste oud en het laatste nieuw', () => {
    const w = wereld(); w.sla(-1, 9);
    const bladen = vind(w.ov, 'sb-omslag-blad'); assert.strictEqual(bladen.length, 9);
    const wat = (b, k) => op(b, k).map(d => d.kids[0]?.tekst || 'leeg')[0];
    assert.deepStrictEqual(bladen.map(b => wat(b, 0)), ['oud', ...Array(8).fill('leeg')]);
    assert.deepStrictEqual(bladen.map(b => wat(b, 1)), [...Array(8).fill('leeg'), 'nieuw']);
    const duur = Math.max(...w.log.map(l => (l.o.delay || 0) + (l.o.duration || 760)));
    assert.ok(w.timers[0].t >= duur, 'opruimen vóór het laatste blad ligt'); assert.ok(w.timers[0].t < 1600);
    // Rechtop komen de vellen er van links bij, het nieuwe als laatste bovenop.
    const s = wereld({ staand: true }); s.sla(-1, 9);
    assert.deepStrictEqual(vind(s.ov, 'sb-omslag-blad').map(b => wat(b, 0)), [...Array(8).fill('leeg'), 'nieuw']);
  });
  it('de hoekjes met de pijlen slaan mee om, elk op zijn eigen bladzijde', () => {
    const op = (staand, r) => { const w = wereld({ staand }); w.sla(r);
      const toneel = vind(w.ov, 'sb-omslag')[0], uit = {};
      for (const k of ['sb-page-left', 'sb-page-right']) for (const b of vind(toneel, k)) (uit[k] ||= new Set()).add(b.kids.map(x => x.className.split('--')[1]).join());
      return Object.fromEntries(Object.entries(uit).map(([k, v]) => [k, [...v]])); };
    for (const r of [1, -1]) {
      assert.deepStrictEqual(op(false, r), { 'sb-page-left': ['prev'], 'sb-page-right': ['next'] });
      assert.deepStrictEqual(op(true, r), { 'sb-page-left': [''], 'sb-page-right': ['prev,next'] }, 'rechtop zitten ze onderaan het onderste blad');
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
    for (const [r, wat, onder] of [[1, 'oud', 0], [-1, 'nieuw', 1]]) {
      const w = wereld({ staand: true }); w.sla(r);
      const [blad] = vind(w.ov, 'sb-omslag-blad');
      for (const d of op(blad, 0)) assert.deepStrictEqual(d.kids.map(x => [x.className, x.tekst]), [['sb-page-left', wat], ['sb-page-right', wat]]);
      assert.strictEqual(vind(w.ov, 'sb-omslag-stil').length, onder);
    }
  });
  it('het boek weet dat er een blad draait, en vergeet dat weer', () => {
    for (const doe of ['sla', 'open']) {
      const w = wereld(), af = doe === 'sla' ? w.sla(1) : w.open(), boek = w.ov.kids[0];
      assert.match(boek.className, /sb-book--draait/); af(); assert.doesNotMatch(boek.className, /sb-book--draait/);
    }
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
  it('één blad per spreuk, en hooguit negen', () => {
    const { O } = wereld(); assert.deepStrictEqual([1, -1, 3, -4, 40, -11].map(O.vellen), [1, 1, 3, 4, 9, 9]);
  });
  it('na de laatste spreuk bladert het hele boek terug, en andersom', () => {
    const blok = app.slice(app.indexOf('window._sbGoTo = '), app.indexOf('//  JE KOMT TEKORT'));
    const keer = [], st = { idx: 11, spells: Array(12).fill({}) }, { O } = wereld();
    const c = { window: {}, document: { getElementById: () => ({}) }, _sbState: st, _sbBlad: null, vellen: O.vellen, _sbRender() {},
      slaOm: (o) => { keer.push([o.richting, o.aantal]); o.ververs(); return null; } };
    vm.runInNewContext(blok, c);
    c.window._sbNext(); assert.strictEqual(st.idx, 0); c.window._sbPrev(); assert.strictEqual(st.idx, 11);
    c.window._sbPrev(); c.window._sbNext(); c.window._sbGoTo(8);
    assert.deepStrictEqual(keer, [[-1, 9], [1, 9], [-1, 1], [1, 1], [-1, 3]]);
  });
  it('het blad ligt boven het boek, en de bladzijden kruipen er niet overheen', () => {
    const regel = (k) => css.slice(css.indexOf(`\n${k} {`)).split('}')[0];
    const z = Number(regel('.sb-omslag').match(/z-index: (\d+)/)[1]), blz = Number(regel('.sb-page-left, .sb-page-right').match(/z-index: (\d+)/)[1]);
    assert.ok(z > blz, `${z} tegen ${blz}`);
  });
  it('het boek gebruikt hem: doortikken laat landen, vegen werkt', () => {
    const ga = app.slice(app.indexOf('window._sbGoTo = '), app.indexOf('//  JE KOMT TEKORT'));
    assert.match(ga, /_sbBlad\?\.\(\);[\s\S]*slaOm\(\{/);
    assert.match(app, /_veegNavigatie\(document\.getElementById\('sb-book'\)/);
    assert.match(app, /id="sb-zijpaneel" data-geen-veeg/);
    assert.match(css, /\.sb-omslag-stil, \.sb-omslag-vel, \.sb-omslag-kant \{ isolation: isolate/);
  });
});
