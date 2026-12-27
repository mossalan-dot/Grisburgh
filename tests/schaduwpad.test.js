// Het schaduwpad van de Rogue: een doolhof dat altijd te halen is, een wacht die
// echt kijkt, en een Sneak Attack waar Cunning Strike d6'en vanaf haalt.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const SP = require('../lib/schaduwpad'), KK = require('../lib/klassekrachten');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = { window: {}, document: {}, performance: { now: () => 0 }, setTimeout };
vm.runInNewContext(`${kaal('sluipspel.js')}\n;const T = toeval;\n(() => { const reeks = (z) => T([...z].reduce((s, l) => s * 31 + l.charCodeAt(0) | 0, 7)); const slag = 0, speel = 0, toon = 0, vlaag = 0, wek = 0, zetStil = 0, isStil = 0, api = {};\n${kaal('schaduwpad.js')}\nthis.X = { maakSpel, maakDoolhof, straal, ziet, verschil, midden, toeval: T, HALF, VER, P, DIK, PLEK, maten, route, langs }; }).call(this);`, c);
const { maakSpel, maakDoolhof, straal, ziet, verschil, midden, toeval, HALF, VER, PLEK, maten, route, langs } = c.X;
const MATEN = [[9, 6], [6, 8], [7, 5]];
// Een speler die het licht mijdt, of (`dom`) recht op zijn doelwit afrent.
function speelt(zaad, [k, r], { dom = false, max = 240 } = {}) {
  const S = maakSpel(zaad, k, r), rol = toeval(zaad + 9); let t = 0, pogingen = 1;
  const licht = (a) => { const q = S.d.plek(a), w = S.wacht, l = Math.hypot(q[0] - w.x, q[1] - w.y); return l < VER + .3 && Math.abs(verschil(w.hoek, Math.atan2(q[1] - w.y, q[0] - w.x))) < HALF + .25 && ziet(S.d, [w.x, w.y], q); };
  for (let i = 0; t < max; i++, t += 1 / 40) {
    if (i % 8 === 0) { const a = S.cel(S.ik), W = S.cel(S.wacht), p = dom ? null : S.d.pad(a, W, licht);
      if (dom || (p && !licht(a))) S.naar(W); else if (rol() < .1) S.naar((rol() * S.d.n) | 0);
      else { const v = Array.from({ length: S.d.n }, (_, x) => x).filter(x => !licht(x) || S.schuil.has(x)).sort((x, y) => S.d.pad(a, x).length - S.d.pad(a, y).length)[0]; if (v != null) S.naar(v); } }
    const uit = S.stap(1 / 40);
    if (uit === 'raak') return { raak: true, t, pogingen };
    if (uit === 'gezien') { if (dom) return { raak: false }; pogingen++; S.opnieuw(); }
  }
  return { raak: false, t, pogingen };
}

describe('Het doolhof', () => {
  it('hangt helemaal aan elkaar en heeft meer dan één weg', () => {
    for (const [k, r] of MATEN) for (let z = 1; z <= 60; z++) {
      const d = maakDoolhof(z * 977, k, r); let wegen = 0, dood = 0;
      for (let a = 0; a < d.n; a++) { assert.ok(d.pad(0, a), `${z}: ${a} is onbereikbaar`); const w = d.wegen(a).length; wegen += w; if (w === 1) dood++; }
      assert.ok(wegen / 2 > d.n + 1, 'zonder lussen kom je nooit achter hem'); assert.ok(dood <= d.n * .16, `${z}: ${dood} doodlopend`);
    }
  });
  it('is bij hetzelfde zaad hetzelfde, en heeft een muur om alles heen', () => {
    const plat = (z) => { const d = maakDoolhof(z, 8, 5); return Array.from({ length: d.n }, (_, a) => d.wegen(a).join()).join('|'); };
    assert.strictEqual(plat(5), plat(5)); assert.notStrictEqual(plat(5), plat(6));
    const d = maakDoolhof(3, 7, 5); for (let q = 0; q < d.breed; q += .07) { assert.ok(d.muur(q, .1) && d.muur(q, d.hoog - .1)); } for (let q = 0; q < d.hoog; q += .07) assert.ok(d.muur(.1, q) && d.muur(d.breed - .1, q));
  });
  it('laat licht staan bij een muur en door bij een opening', () => {
    const d = maakDoolhof(11, 8, 6); let dicht = 0, open = 0;
    for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) { const l = straal(d, midden(x), midden(y), 0, 1.3); if (d.dicht(x, y, x + 1, y)) { dicht++; assert.ok(Math.abs(l - .5) < .02, `${x},${y}: ${l}`); } else { open++; assert.strictEqual(l, 1.3); } }
    assert.ok(dicht > 5 && open > 5);
  });
});

describe('De wacht', () => {
  it('is te halen voor wie uit het licht blijft, op elk doolhof', () => {
    const t = []; for (const m of MATEN) for (let z = 1; z <= 40; z++) { const u = [0, 1, 2].map(p => () => speelt(z * 7919 + p * 100003, m)).reduce((v, f) => (v?.raak ? v : f()), null); assert.ok(u.raak, `${m} zaad ${z}`); t.push(u.t); }
    t.sort((a, b) => a - b); assert.ok(t[t.length >> 1] < 25, `mediaan ${t[t.length >> 1]}`);
  });
  it('ziet je als je recht op hem afrent, in elk geval vaak genoeg', () => {
    let n = 0; for (const m of MATEN) for (let z = 1; z <= 60; z++) if (speelt(z * 7919, m, { dom: true, max: 60 }).raak) n++;
    assert.ok(n < 180 * .6, `${n} van de 180 keer lukte het zonder te sluipen`); assert.ok(n > 180 * .15, `${n} van de 180: dan is er geen beginnen aan`);
  });
  const opstelling = () => { const S = maakSpel(3, 6, 4), d = S.d, a = Array.from({ length: d.n }, (_, x) => x).find(x => !d.dicht(...d.xy(x), d.xy(x)[0] + 1, d.xy(x)[1]) && !d.dicht(d.xy(x)[0] + 1, d.xy(x)[1], d.xy(x)[0] + 2, d.xy(x)[1])); S.schuil.clear(); const [x, y] = d.plek(a); Object.assign(S.wacht, { x, y, rust: 99, pad: [] }); const [bx, by] = d.plek(a + 2); Object.assign(S.ik, { x: bx, y: by }); return { S, a }; };
  const kijkt = (S, hoek, sec = 2) => { let uit = null; for (let i = 0; i < sec * 50 && !uit; i++) { S.wacht.hoek = S.wacht.basis = hoek; S.wacht.kijk = 0; const u = S.stap(.02); if (u === 'gezien' || u === 'raak') uit = u; } return uit; };
  it('ziet alleen wat voor hem ligt', () => { assert.strictEqual(kijkt(opstelling().S, 0), 'gezien'); assert.strictEqual(kijkt(opstelling().S, Math.PI), null); });
  it('ziet je niet in een schuilplek, en niet door een muur', () => {
    const { S, a } = opstelling(); S.schuil.add(a + 2); assert.strictEqual(kijkt(S, 0), null); assert.strictEqual(S.alarm, 0);
    const T = opstelling().S, d = T.d, b = Array.from({ length: d.n }, (_, x) => x).find(x => d.xy(x)[0] < 5 && d.dicht(...d.xy(x), d.xy(x)[0] + 1, d.xy(x)[1])); [T.wacht.x, T.wacht.y] = d.plek(b); [T.ik.x, T.ik.y] = d.plek(b + 1); assert.strictEqual(kijkt(T, 0), null);
  });
  it('wordt van achteren geraakt, en vergeet je als je op tijd weg bent', () => {
    const { S, a } = opstelling(); S.naar(a); assert.strictEqual(kijkt(S, Math.PI, 3), 'raak');
    const T = opstelling().S; kijkt(T, 0, .2); assert.ok(T.alarm > .12 && T.alarm < 1); kijkt(T, Math.PI, 2); assert.strictEqual(T.alarm, 0);
  });
  it('kijkt op elk moment ergens heen', () => { for (let z = 1; z < 30; z++) { const S = maakSpel(z, 7, 5); for (let i = 0; i < 1500; i++) { S.stap(.03); assert.ok(Number.isFinite(S.wacht.hoek) && Number.isFinite(S.wacht.x), `${z} op ${i}`); if (S.klaar) S.opnieuw(); } } });
});

describe('Het scherm', () => {
  it('kent elke plek die de server kent, en andersom', () => { assert.deepStrictEqual(Object.keys(PLEK).sort(), [...SP.PLEKKEN].sort()); });
  it('houdt vakjes groot genoeg voor een vinger', () => { for (const [b, h] of [[338, 300], [410, 330], [800, 640], [600, 330]]) { const [k, r] = maten(b, h); assert.ok(k >= 5 && r >= 4); assert.ok(Math.min(b / (k * 1.3 + .6), h / (r * 1.3 + .6)) >= 36, `${b}x${h}: ${k}x${r}`); } });
  it('laat de sluiper op tafel nooit door een muur lopen', () => { for (let z = 1; z < 60; z++) { const d = maakDoolhof(z * 31, 8, 5), p = route(d); assert.ok(p.length >= 5, `${z}: ${p.length}`); for (let s = 0; s < p.length; s += .05) { const q = langs(d, p, s); assert.ok(!d.muur(q.x, q.y), `${z} ${s}`); assert.ok(Number.isFinite(q.hoek)); } } });
  it('stuurt pas iets als je raakt of het sluipen overslaat', () => {
    const s = lees('public', 'js', 'schaduwpad.js'); assert.strictEqual((s.match(/api\.post\(/g) || []).length, 1); assert.match(s.match(/async function _sla[\s\S]*?\n}/)[0], /api\.post\(/);
    assert.deepStrictEqual([...s.matchAll(/_sla\((\w+)\)/g)].map(m => m[1]).sort(), ['false', 'gesluipt', 'true']); assert.match(s, /if \(uit === 'raak'\) _sla\(true\)/); assert.doesNotMatch(s.match(/async function _gezien[\s\S]*?\n}/)[0], /_sla|api/);
  });
  it('geeft Sneak Attack geen tweede knop op het blad', () => assert.match(lees('public', 'js', 'klassekracht.js'), /_actiesHtml\(k, k\.acties\.filter\(a => [^)]*!a\.sluip\b/));
});

describe('Cunning Strike', () => {
  it('heeft bij elk effect zijn SRD-tekst en prijs', () => {
    assert.strictEqual(SP.TRUCS.length, 7); const S = require('../bronnen/srd-features.json');
    for (const t of SP.lijst(20, 'Thief')) { assert.match(t.tekst, /^[A-Z][\s\S]+\.$/, t.id); assert.ok(!/Cost:/.test(t.tekst)); const bron = SP.TRUCS.find(x => x.id === t.id); assert.ok(S[bron.bron].includes(`${t.naam} (Cost: ${t.kost}d6)`), t.id); if (t.save) assert.ok(t.tekst.includes(`${t.save} saving throw`), t.id); else assert.ok(!/saving throw/.test(t.tekst)); }
  });
  it('komt op level 5, 11 en 14, en Stealth Attack alleen bij een Thief', () => {
    const n = (l, sub) => SP.lijst(l, sub).length; assert.deepStrictEqual([n(4), n(5), n(13), n(14), n(8, 'Thief'), n(9, 'Thief'), n(9, 'Assassin')], [0, 3, 3, 6, 3, 4, 3]); assert.deepStrictEqual([4, 5, 10, 11].map(SP.hooguit), [0, 1, 1, 2]);
  });
  it('rekent de d6\'en af, en weigert wat niet kan', () => {
    assert.strictEqual(SP.kies([], 14).over, 7); assert.strictEqual(SP.kies(['trip'], 5).over, 2); assert.strictEqual(SP.kies(['knockout', 'trip'], 14).over, 0); assert.strictEqual(SP.kies(['trip', 'trip'], 5).over, 2);
    assert.ok(SP.kies(['knockout', 'daze'], 14).fout); assert.ok(SP.kies(['trip', 'poison'], 10).fout); assert.ok(SP.kies(['daze'], 13).fout); assert.ok(SP.kies(['onzin'], 20).fout); assert.strictEqual(SP.kies('trip', 5).over, 3);
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-sd-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('Sneak Attack op de server', () => {
  let server, io, dm; const id = {};
  const sneak = (wie, b = {}) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'rogue', actie: 'sneak', ...b }, dm);
  const actie = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht.klassen.find(k => k.id === 'rogue').acties.find(a => a.id === 'sneak');
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); };
    await maak('jong', { klasse: 'Rogue', level: 3, dex: 16 }); await maak('oud', { klasse: 'Rogue', subclass: 'Thief', level: 14, dex: 20 });
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('vertelt wat je kunt', async () => {
    const j = (await actie('jong')).sluip, o = (await actie('oud')).sluip;
    assert.deepStrictEqual([j.dobbels, j.hooguit, j.trucs.length], [2, 0, 0]); assert.deepStrictEqual([o.dobbels, o.hooguit, o.dc, o.trucs.length], [7, 2, 18, 7]); assert.strictEqual(j.tekst.length, 3);
    assert.strictEqual(KK.KLASSEN.rogue.acties.filter(a => a.sluip).length, 1);
  });
  it('rolt wat er overblijft en noemt de saves', async () => {
    const a = (await sneak('jong')).body.uitkomst; assert.strictEqual(a.worpen.length, 2); assert.strictEqual(a.getal, a.worpen[0] + a.worpen[1]);
    const b = (await sneak('oud', { trucs: ['trip', 'stealth'], plek: 'tuin', zaad: 77 })).body.uitkomst; assert.strictEqual(b.worpen.length, 5); assert.strictEqual(b.formule, '5d6'); assert.match(b.tekst, /Trip \(Dexterity save DC 18\) · Stealth Attack$/); assert.deepStrictEqual(b.sluip, { plek: 'tuin', zaad: 77 });
    const k = (await sneak('oud', { trucs: ['knockout', 'trip'], plek: '../../etc', zaad: 'x' })).body.uitkomst; assert.deepStrictEqual([k.getal, k.worpen], [0, []]); assert.deepStrictEqual(k.sluip, { plek: 'kerker', zaad: 1 });
  });
  it('weigert wat je niet kent of niet kunt betalen', async () => { assert.strictEqual((await sneak('jong', { trucs: ['trip'] })).status, 409); assert.strictEqual((await sneak('oud', { trucs: ['knockout', 'obscure'] })).status, 409); assert.strictEqual((await sneak('oud', { trucs: ['trip', 'poison', 'daze'] })).status, 409); });
});
