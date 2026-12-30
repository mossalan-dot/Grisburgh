// Stijlen per campagne: perkament is de bron, en een andere stijl is er een vertaling van.
// Twee dingen mogen nooit stil misgaan: een campagne op perkament merkt er niets van, en in
// een andere stijl blijft elke knop leesbaar. Dat laatste rekenen we na voor de hele stylesheet.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), vm = require('vm');

const stijlen = require('../lib/stijlen');
const WORTEL = path.join(__dirname, '..'), bron = (f) => fs.readFileSync(path.join(WORTEL, f), 'utf8');
const css = bron('public/css/theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
const NAMEN = Object.keys(stijlen.STIJL);

const licht = (c) => c.slice(0, 3).map(v => ((v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { a = licht(a); b = licht(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
const KLEUR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi, dicht = (c) => c && (c[3] === null || parseFloat(c[3]) >= .9);
/** Het slechtste contrast van een regel die zelf letter én vlak zet, of niets als dat niet te zeggen is. */
function leesbaar(blok) {
  const k = blok.match(/(?:^|;)\s*color\s*:\s*([^;]+)/), v = blok.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/);
  if (!k || !v || /url|var|mix/.test(k[1] + v[1])) return null;
  const vlak = (v[1].match(KLEUR) || []).map(stijlen.lees), l = k[1].match(KLEUR), letter = l && stijlen.lees(l[0]);
  return vlak.length && vlak.every(dicht) && dicht(letter) ? Math.min(...vlak.map(c => contrast(c, letter))) : null;
}

describe('De vertaling van de stylesheet', () => {
  for (const naam of NAMEN) {
    const uit = stijlen.vertaal(css, stijlen.STIJL[naam]);
    it(`${naam}: elke knop die in perkament leesbaar is, is dat hier ook`, () => {
      let geteld = 0; const fout = [];
      for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
        if (/stijl-staal/.test(m[1]) || !(leesbaar(m[2]) >= 4)) continue;
        geteld++;
        for (const x of stijlen.vertaal(m[0], stijlen.STIJL[naam]).matchAll(/\{([^{}]*)\}/g)) { const c = leesbaar(x[1]); if (c !== null && c < 3) fout.push(`${c.toFixed(1)} ${m[1].trim()}`); }
      }
      assert.ok(geteld > 200, `maar ${geteld} regels nagerekend`);
      assert.deepStrictEqual(fout, []);
    });
    it(`${naam}: er gaat geen regel verloren en er komt geen onzin in`, () => {
      assert.strictEqual((uit.match(/\{/g) || []).length, (uit.match(/\}/g) || []).length);
      assert.ok((uit.match(/\{/g) || []).length >= (css.match(/\{/g) || []).length);
      assert.doesNotMatch(uit, /NaN|undefined/); assert.doesNotMatch(uit.replace(/\.stijl-staal[^}]*\}/g, ''), /Cinzel|IM Fell/);
    });
  }
  it('een brief blijft licht, en een gewoon vlak wordt donker', () => {
    const vlak = (sel) => licht(stijlen.lees(stijlen.vertaal(`${sel}{background:#f2e8d2}`, stijlen.STIJL.noir).match(KLEUR)[0]));
    assert.ok(vlak('.perk-blad') > .6); assert.ok(vlak('.entity-card') < .05);
  });
  it('rood, groen en blauw houden hun betekenis', () => {
    const [r, g, b] = ['#8a2a1a', '#2f6b2a', '#2a4a8a'].map(k => stijlen.kleur(stijlen.lees(k).slice(0, 3), stijlen.STIJL.scifi, 'vlak'));
    assert.ok(r[0] > r[1] && r[0] > r[2]); assert.ok(g[1] > g[0] && g[1] > g[2]); assert.ok(b[2] > b[0] && b[2] > b[1]);
  });
  it('de voorbeelden in de kiezer laten zien hoe een stijl eruitziet, dus die vertaalt hij niet', () => {
    const regels = (css.match(/\.stijl-staal[^{}]*\{[^{}]*\}/g) || []).join('\n'); assert.ok(regels.length > 200);
    assert.strictEqual(stijlen.vertaal(regels, stijlen.STIJL.noir), regels);
  });
  it('elk icoon dat een stijl ruilt bestaat', () => {
    const sprite = bron('public/img/icons.svg');
    for (const n of NAMEN) for (const [van, naar] of Object.entries(stijlen.STIJL[n].iconen)) for (const i of [van, naar]) assert.ok(sprite.includes(`id="icon-${i}"`), `${n}: ${i}`);
  });
});

describe('Kleuren die JavaScript zelf zet', () => {
  // Het script draait echt, met net genoeg browser eromheen.
  const canvas = (naam) => {
    class Doek { set fillStyle(v) { this.f = v; } get fillStyle() { return this.f; } set strokeStyle(v) { this.s = v; } get strokeStyle() { return this.s; } set shadowColor(v) { this.h = v; } get shadowColor() { return this.h; } set font(v) { this.l = v; } get font() { return this.l; } }
    class Verloop { addColorStop(p, k) { this.k = k; } }
    const el = { nodeType: 1, querySelectorAll: () => [], addEventListener() {} };
    const w = { CanvasRenderingContext2D: Doek, CanvasGradient: Verloop, MutationObserver: class { observe() {} }, document: { documentElement: el, body: el, addEventListener() {}, querySelectorAll: () => [] }, console };
    w.window = w; w.globalThis = w; w.self = w;
    vm.runInNewContext(bron('lib/stijlen.js') + bron('lib/stijl-scherm.js').replace(/NAAM'/g, `${naam}'`), w);
    return w;
  };
  it('een canvas krijgt de kleuren van de stijl', () => {
    const w = canvas('scifi'), d = new w.CanvasRenderingContext2D(); d.fillStyle = '#c9a040';
    const c = stijlen.lees(d.fillStyle); assert.ok(c[2] > c[0], `goud werd ${d.fillStyle}`);
    assert.strictEqual(w._stijl.naam, 'scifi'); assert.strictEqual(w._stijl.iconen.castle, 'satellite');
  });
});

describe('Kiezen, bewaren en uitserveren', () => {
  const MAP = path.join(os.tmpdir(), `grisburgh-stijl-${process.pid}-${Date.now()}`);
  let server, io, dm;
  const vraag = (method, p, body, cookie) => new Promise((klaar, mis) => {
    const json = body && JSON.stringify(body);
    const r = http.request({ method, host: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
      let t = ''; res.on('data', c => t += c); res.on('end', () => { let j = null; try { j = JSON.parse(t); } catch {} klaar({ status: res.statusCode, kop: res.headers, tekst: t, json: j, cookie: (res.headers['set-cookie'] || [''])[0].split(';')[0] }); });
    }); r.on('error', mis); r.end(json);
  });
  const zet = (theme) => vraag('PUT', '/api/meta/app', { theme }, dm);
  const pagina = async () => (await vraag('GET', '/grisburgh')).tekst;
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = MAP; delete process.env.DEV_AUTO_DM; process.env.DM_PASSWORD = 'stijlproef-1';
    for (const m of ['../config', '../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server'); server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await vraag('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'stijlproef-1' })).cookie;
  });
  after(async () => { io.close(); await new Promise(r => server.close(r)); fs.rmSync(MAP, { recursive: true, force: true }); });

  it('perkament krijgt de gewone stylesheet en geen regel van dit alles', async () => {
    const h = await pagina();
    assert.match(h, /\/css\/theme\.css\?v=\d+/); assert.doesNotMatch(h, /\/stijl\//); assert.doesNotMatch(h, /data-theme/);
  });
  it('een onbekende stijl wordt geweigerd', async () => {
    assert.strictEqual((await zet('roze')).status, 400); assert.strictEqual((await zet('constructor')).status, 400);
    assert.strictEqual((await vraag('GET', '/stijl/constructor/x/theme.css')).status, 404);
  });
  it('kiest de DM een stijl, dan krijgt iedereen die', async () => {
    assert.strictEqual((await zet('noir')).status, 200);
    const h = await pagina(), vel = h.match(/\/stijl\/noir\/\w+\/theme\.css/);
    assert.ok(vel); assert.match(h, /data-theme="noir"/); assert.doesNotMatch(h, /\/css\/theme\.css/);
    const r = await vraag('GET', vel[0]); assert.strictEqual(r.status, 200); assert.match(r.kop['content-type'], /text\/css/); assert.match(r.kop['cache-control'], /immutable/);
    const oud = await vraag('GET', '/stijl/noir/oud/theme.css'); assert.doesNotMatch(oud.kop['cache-control'] || '', /immutable/, 'een oud adres mag niet dertig dagen blijven staan');
    assert.match((await vraag('GET', '/manifest.webmanifest?campagne=grisburgh')).tekst, new RegExp(stijlen.STIJL.noir.balk));
  });
  it('alleen de DM kiest', async () => {
    assert.ok((await vraag('PUT', '/api/meta/app', { theme: 'scifi' })).status >= 400);
    assert.match(await pagina(), /data-theme="noir"/);
    assert.strictEqual((await vraag('GET', '/api/meta', null, dm)).json.stijlen.length, NAMEN.length + 1);
  });
  it('een stijl van vroeger die niet meer bestaat is gewoon perkament', async () => {
    const f = path.join(MAP, 'campaigns', 'grisburgh', 'meta.json'), m = JSON.parse(fs.readFileSync(f)); m.theme = 'hp'; fs.writeFileSync(f, JSON.stringify(m));
    assert.doesNotMatch(await pagina(), /data-theme|\/stijl\//);
    assert.strictEqual((await vraag('GET', '/api/meta', null, dm)).json.theme, 'default');
  });
});

describe('Op papier', () => {
  const blad = '<style>body{background:#f2e8d2;color:#2a1a08}h1{color:#b8892b;font-family:Cinzel}</style><h1>Bram</h1>';
  it('blijft perkament precies wat het was', () => assert.strictEqual(stijlen.drukwerk(blad, 'default'), blad));
  it('is een andere stijl licht genoeg om af te drukken', () => {
    const k = stijlen.drukwerk(blad, 'noir').match(/background:([^;]+);color:([^}]+)\}/); assert.ok(k);
    assert.ok(licht(stijlen.lees(k[1])) > .6); assert.ok(licht(stijlen.lees(k[2])) < .1);
  });
});
