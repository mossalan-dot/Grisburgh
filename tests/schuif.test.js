// **Bladeren, tabs en filteren (`public/js/schuif.js` en `_flip`).**
// Wat hier telt is niet hoe het eruitziet maar dat er nooit iets blijft hangen:
// geen leeg venster, geen scheef blad, geen schim die de app voor een tegel aanziet.
const { describe, it, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const wacht = (ms) => new Promise(r => setTimeout(r, ms));

const klassen = () => { const s = new Set(); return { add: k => s.add(k), remove: k => s.delete(k), contains: k => s.has(k) }; };
function maakEl() {
  const el = { style: {}, classList: klassen(), isConnected: false, anims: [], querySelectorAll: () => [],
    animate(frames, opties) { const a = { frames, opties, currentTime: 0, weg: false, cancel() { this.weg = true; } }; el.anims.push(a); return a; } };
  return el;
}

describe('Bladeren', () => {
  let S, lijf, bak, plek;
  before(async () => {
    S = await import('data:text/javascript;base64,' + Buffer.from(lees('js', 'schuif.js')).toString('base64'));
  });
  beforeEach(() => { lijf = maakEl(); bak = maakEl(); plek = { lijf: () => lijf, bak: () => bak }; });
  // Alles wat onzichtbaar maakt en blíjft staan (fill) moet weer afgezet zijn.
  const blijftHangen = () => lijf.anims.filter(a => a.opties.fill === 'forwards' && !a.weg).length;

  it('kiest pas een richting na genoeg beweging, en leest schuin niet als opzij', () => {
    assert.equal(S.gebaar(8, 3), null);
    assert.equal(S.gebaar(-30, 6), 'opzij');
    assert.equal(S.gebaar(20, 18), 'omlaag');
  });
  it('leest een korte snelle tik als veeg, en terugduwen als bedenken', () => {
    assert.equal(S.veeg(-60, 4, 500), 1); assert.equal(S.veeg(60, 4, 500), -1);
    assert.equal(S.veeg(-24, 3, 40), 1, 'kort maar snel');
    assert.equal(S.veeg(-24, 3, 600), 0, 'kort en traag');
    assert.equal(S.veeg(-90, 4, 500, 0.6), 0, 'hij duwde het blad weer terug');
    assert.equal(S.veeg(-60, 55, 100), 0, 'schuin is lezen');
    assert.ok(Math.abs(S.tempo([[0, 0], [100, 400], [140, 440], [180, 480]], 485) - 1) < .01, 'alleen het laatste stukje telt');
    assert.equal(S.tempo([[0, 0], [90, 100]], 600), 0, 'stilgehouden is geen zwiep');
  });
  it('laat een venster vallen als je ver of snel genoeg trekt', () => {
    assert.ok(S.laatVallen(170, 0, 700)); assert.ok(S.laatVallen(40, 1, 700));
    assert.ok(!S.laatVallen(60, .1, 700)); assert.ok(!S.laatVallen(170, -.5, 700), 'hij ging weer omhoog'); assert.ok(!S.laatVallen(10, 2, 700));
  });
  it('ziet het verschil tussen een leeg veld en getypte tekst', () => {
    const met = (...v) => S.ingevuld({ querySelectorAll: () => v });
    assert.equal(met({ type: 'textarea', value: 'a', defaultValue: 'a' }), false);
    assert.equal(met({ type: 'textarea', value: 'ab', defaultValue: 'a' }), true);
    assert.equal(met({ type: 'checkbox', checked: true, defaultChecked: false }), true);
    const m = lees('js', 'schuif.js').split('export function magTrekken')[1].split('\n}')[0]; assert.match(m, /#entity-form'\) \|\| ingevuld\(modal\)\) return false/); assert.match(m, /n\.scrollTop > 0\) return false/);
  });
  it('volgt je vinger eerst precies en daarna stroever', () => {
    assert.equal(S.sleep(-50), -50);
    assert.ok(S.sleep(200) < 130 && S.sleep(200) > 80);
  });
  it('veert terug als er geen buur is', () => {
    S.blader(1, () => false, plek);
    assert.equal(blijftHangen(), 0);
    const terug = lijf.anims.at(-1);
    assert.match(terug.frames[0].transform, /translateX\(-22px\)/);
    assert.equal(terug.frames[1].transform, 'none');
  });
  it('zet het blad terug als het kaartje niet binnenkomt', async () => {
    S.blader(1, () => Promise.reject(new Error('netwerk')), plek);
    assert.equal(blijftHangen(), 1);
    await wacht(5);
    assert.equal(blijftHangen(), 0);
  });
  it('laat bij snel doorklikken de eerste de tweede niet terugzetten', async () => {
    let klaar;
    S.blader(1, () => Promise.resolve(), plek);
    S.blader(1, () => new Promise(r => { klaar = r; }), plek);
    await wacht(5);
    assert.equal(blijftHangen(), 1, 'de tweede is nog onderweg');
    const naVullen = S.wissel(plek);
    naVullen(); klaar();
    assert.equal(blijftHangen(), 0);
    assert.match(lijf.anims.at(-1).frames[0].transform, /translateX\(56px\)/);
  });
  it('komt bij terugbladeren van de andere kant', () => {
    S.blader(-1, () => S.wissel(plek)(), plek);
    assert.match(lijf.anims.at(-1).frames[0].transform, /translateX\(-56px\)/);
  });
  it('doet niets als het venster gewoon opnieuw gevuld wordt', () => {
    assert.equal(S.wissel(plek), null);
  });
  it('laat het blad onder je vinger los zonder iets achter te laten', () => {
    S.volg(-60, plek);
    assert.equal(lijf.style.transform, 'translateX(-60px)');
    S.los(plek);
    assert.equal(lijf.style.transform, '');
  });
  it('laat het streepje niet over twee regels glijden', () => {
    const a = { left: 0, top: 0, width: 100 }, b = { left: 200, top: 0, width: 60 };
    const s = S.streepVan(a, b, 10);
    assert.equal(s.dx, -180);
    assert.equal(s.schaal, 2);
    assert.equal(s.zelfdeRegel, true);
    assert.equal(S.streepVan(a, { ...b, top: 34 }).zelfdeRegel, false);
  });
});

describe('De bedrading van het bladeren', () => {
  const stuk = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); return s.slice(i, s.indexOf(tot, i)); };
  it('neemt het oude blad mee vóór het venster gevuld wordt', () => {
    const f = stuk(lees('js', 'app.js'), 'function openModal(', '\nfunction closeModal');
    assert.ok(f.includes('_schuif?.wissel()'));
    assert.ok(f.indexOf('_schuif?.wissel()') < f.indexOf('_body.innerHTML = bodyHtml'));
    assert.ok(f.indexOf('_schuifIn?.()') > f.indexOf('_body.innerHTML = bodyHtml'));
  });
  it('laat een kaartje dat nog onderweg is het gesloten venster niet heropenen', () => {
    const f = stuk(lees('js', 'app.js'), 'function _closeModalNu(', '\n}');
    assert.match(f, /_schuif\?\.stop\(\)/);
    assert.match(f, /_detailLaatMaar\?\.\(\)/);
  });
  it('laat elke bron zeggen dat er geen buur is', () => {
    for (const b of ['app.js', 'render-bestiarium.js', 'render-vaardigheden.js']) {
      const s = lees('js', b);
      const bronnen = s.split('window._bladerBron = (').slice(1);
      assert.ok(bronnen.length, b);
      for (const x of bronnen) assert.match(x.slice(0, x.indexOf('};')), /return false;/, b);
    }
  });
});

describe('Een tegel die groeit of krimpt', () => {
  const s = lees('js', 'render-campagne.js'), van = s.indexOf('const GROEI_MS'), tot = s.indexOf('// Klapt een tegel half');
  const gezicht = (opties, maat = { w: 150, h: 200 }) => {
    const klas = klassen(), oud = { ...maakEl(), _maat: maat, style: {}, querySelectorAll: () => [], removeAttribute: () => {}, setAttribute: () => {}, remove() { el.kids.pop(); } };
    const el = { kids: [], classList: klas, clientLeft: 1, clientTop: 1, appendChild(x) { this.kids.push(x); }, querySelector() { return this.kids[0] || null; } };
    const ctx = vm.createContext({ setTimeout: (f) => { el.klaar = f; } });
    vm.runInContext(s.slice(van, tot), ctx);
    return { el, oud, r: ctx._vorigGezicht(el, oud, { width: 300, height: 420 }, opties) };
  };
  it('neemt het oude gezicht mee, precies op maat, en ruimt het op', () => {
    const { el, oud } = gezicht();
    assert.equal(oud.style.transform, 'scale(2,2.1)');
    assert.equal(oud.style.left, '-1px');
    assert.ok(oud.inert && el.classList.contains('tegel--groeit'));
    const f = oud.anims[0].frames; assert.equal(f[0].opacity, 1); assert.equal(f.at(-1).opacity, 0);
    el.klaar();
    assert.equal(el.kids.length, 0); assert.ok(!el.classList.contains('tegel--groeit'));
  });
  it('laat het bij het krimpen van een venster juist verschijnen', () => {
    const f = gezicht({ traag: true, ms: 320 }).oud.anims[0].frames;
    assert.equal(f[0].opacity, 0); assert.equal(f.at(-1).opacity, 1);
  });
  it('laat bij omkeren het gezicht dat nog oploste staan, en de weg terug begint waar het venster was', () => {
    const f = s.slice(van, tot); assert.match(f, /querySelectorAll\('\.tegel-vorig \.tegel-vorig'\)\.forEach\(x => x\.remove/); assert.doesNotMatch(f, /oud\.querySelectorAll\('\.tegel-vorig'\)\.forEach/);
    assert.match(f, /closest\('\.tegel-vorig'\) === oud/);
    const w = s.split('async function _vensterUitTegel')[1].split('window._tegelVensterUit =')[0];
    assert.ok(w.indexOf('const begin =') < w.indexOf('_groeiA?.cancel()') && w.indexOf('_groeiA?.cancel()') < w.indexOf('const r1 =')); assert.match(w, /transform: begin, opacity: 1/);
  });
  it('doet niets zonder maat', () => { assert.equal(gezicht({}, null).r, null); });
  it('meet de tegel vóór de wissel, en laat buren gelijk oplopen', () => {
    const f = s.slice(s.indexOf('function _flip('), s.indexOf('// ── Groeien en krimpen'));
    assert.ok(f.indexOf('el._maat =') > 0 && f.indexOf('el._maat =') < f.indexOf('  mutate();\n  const rustig'));
    assert.ok(f.indexOf('_flipA?.cancel()') < f.indexOf('  mutate();\n  const rustig'));
    assert.match(f, /easing: groei \? GROEI_VAART/); assert.match(f, /groei \? GROEI_MS/);
  });
});

describe('Zoeken en filteren in het raster', () => {
  // Een raster van nep-tegels: elk 100 hoog, onder elkaar.
  function draai(voor, na, opties) {
    const bron = lees('js', 'render-campagne.js');
    const van = bron.indexOf('function _flip('), tot = bron.indexOf('// Het raster vullen na zoeken');
    const tegel = (k) => { const e = maakEl(); e.dataset = { sleutel: k };
      e.removeAttribute = () => { delete e.dataset.sleutel; }; e.setAttribute = () => {}; e.remove = () => { grid.kids = grid.kids.filter(x => x !== e); };
      e.getBoundingClientRect = () => { const i = grid.kids.filter(x => x.dataset.sleutel).indexOf(e); return { left: 0, top: i * 100, bottom: i * 100 + 90, width: 80, height: 90 }; };
      return e; };
    const grid = { kids: voor.map(tegel), style: {}, classList: klassen(), scrollLeft: 0, scrollTop: 0, offsetHeight: 0,
      querySelectorAll: () => grid.kids.filter(x => x.dataset.sleutel), appendChild: (e) => grid.kids.push(e),
      get childElementCount() { return grid.kids.length; }, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
    const ctx = vm.createContext({ window: { innerHeight: 800 }, performance, setTimeout, clearTimeout,
      getComputedStyle: () => ({ borderLeftWidth: '0px', borderTopWidth: '0px' }) });
    vm.runInContext(bron.slice(van, tot), ctx);
    const doe = (lijst) => ctx._flip(grid, () => { grid.kids = lijst.map(tegel); }, opties);
    doe(na);
    return { grid, doe, op: (k) => grid.kids.find(x => x.dataset.sleutel === k) };
  }
  it('schuift wat blijft, en laat wat wegvalt als schim vervagen', async () => {
    const { grid, op } = draai(['a', 'b', 'c'], ['a', 'c', 'd'], { zacht: true });
    assert.equal(op('a').anims.length, 0, 'a stond al goed');
    assert.match(op('c').anims[0].frames[0].transform, /translate\(0px,\s*100px\)/);
    assert.equal(op('d').anims[0].frames[0].opacity, 0);
    const schim = grid.kids.filter(x => x.classList.contains('tegel-schim'));
    assert.equal(schim.length, 1);
    assert.equal(schim[0].style.top, '100px');
    assert.equal(schim[0].dataset.sleutel, undefined);
    await wacht(260);
    assert.equal(grid.kids.length, 3, 'de schim is weg');
  });
  it('laat bij het openklappen van een tegel geen schimmen achter', () => {
    const { grid } = draai(['a', 'b'], ['a'], {});
    assert.equal(grid.kids.length, 1);
  });
  it('slaat de beweging over bij snel doortypen in een lange lijst', () => {
    const lang = Array.from({ length: 200 }, (_, i) => 's' + i);
    const { grid, doe } = draai(lang, lang, { zacht: true });
    doe(lang.slice(1));
    assert.equal(grid.kids.length, 199);
    assert.ok(grid.kids.every(x => !x.anims.length));
  });
});
