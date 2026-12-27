// De inktrol: een Monk schildert zijn technieken, en pas de laatste haal kost iets.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const IR = require('../lib/inktrol'), KK = require('../lib/klassekrachten');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = { window: {}, document: {}, performance: { now: () => 0 }, setTimeout, cancelAnimationFrame() {}, requestAnimationFrame: () => 0 };
vm.runInNewContext(`${kaal('sigil.js').match(/function reeks[\s\S]*?\n}/)[0]}\n${kaal('penseel.js')}\n;const P = { STAND, haal, vloei, houding };\n(() => { ${kaal('inktrol.js').replace(/^const knip.*$/m, '')}\nthis.I = { TECHNIEK, teken, maakVel, KLANK, ...P }; }).call(this);`, c);
const { TECHNIEK, teken, maakVel, KLANK, STAND, haal, vloei } = c.I;
const monk = KK.KLASSEN.monk.acties.filter(a => a.inkt), IDS = monk.map(a => a.id).sort();

describe('De technieken', () => {
  it('staan in de catalogus, op het papier en in de regeltekst', () => {
    assert.strictEqual(IDS.length, 9); assert.deepStrictEqual(Object.keys(TECHNIEK).sort(), IDS); assert.deepStrictEqual(Object.keys(IR.TEKST).sort(), IDS);
    for (const id of IDS) for (const l of [2, 14, 20]) { const t = IR.tekst(id, l); assert.ok(t.length && t.every(x => /^[A-Z].*[.)]$/.test(x)), `${id} op ${l}: ${t}`); }
    assert.match(IR.tekst('flurry', 9)[0], /two Unarmed Strikes/); assert.match(IR.tekst('flurry', 10)[0], /three/); assert.strictEqual(IR.tekst('flurry', 10).length, 1);
  });
  it('vragen elk om een eigen streek, die op het papier past', () => {
    assert.strictEqual(new Set(IDS.map(id => teken(id))).size, 9); assert.deepStrictEqual([2, 3].map(n => TECHNIEK.flurry.halen(n).length), [2, 3]);
    for (const id of IDS) for (const h of TECHNIEK[id].halen(3)) for (const [x, y] of h) assert.ok(x > 10 && x < 550 && y > 10 && y < 350, id);
  });
  it('geven de figuur op elk moment een hele houding', () => {
    for (const id of IDS) { const T = TECHNIEK[id], n = T.halen(3).length;
      for (const k of T.klank) assert.ok(KLANK[k], k);
      for (let i = 0; i < n; i++) for (let t = 0; t <= 1.0001; t += .02) {
        const b = T.film(t, i, n); assert.ok(b.fig.length, `${id} ${t}`);
        for (const f of b.fig) { for (const k of ['h', 's', 'k', 'a', 'b', 'v', 'w']) assert.ok(f.q[k].every(Number.isFinite), `${id} ${k}`); assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y), `${id} op ${t}`); }
      } }
  });
  it('hebben haren die leegraken: een droog penseel trekt minder ver', () => {
    const tel = (droog) => { let n = 0; const ctx = new Proxy({}, { get: (_, k) => (k === 'lineTo' ? () => n++ : () => {}), set: () => true }); haal(ctx, vloei([[0, 0], [100, 0]]), { droog, zaad: 'q' }); return n; };
    assert.ok(tel(.9) < tel(0) * .85); assert.strictEqual(tel(.5), tel(.5));
  });
});

describe('Schilderen', () => {
  // Een canvas van 560 bij 360, zodat schermpunten en papierpunten hetzelfde zijn.
  const doek = () => ({ width: 560, height: 360, isConnected: true, getContext: () => ({}), getBoundingClientRect: () => ({ left: 0, top: 0, width: 560, height: 360 }) });
  const op = ([clientX, clientY]) => ({ clientX, clientY });
  const vel = () => { const gedaan = []; c.document.createElement = doek; const v = maakVel(doek(), { klaar: (i) => gedaan.push(i), stem: () => {} }); return { v, gedaan }; };
  const trek = (v, lijn, deel = 1, naast = 0) => { const p = vloei(lijn, 6), m = p.slice(0, Math.ceil(p.length * deel)); if (!v.neer(op([m[0][0], m[0][1] + naast]))) return 'mis'; for (const q of m) v.trek(op([q[0], q[1] + naast])); return v.los(); };
  it('telt een haal die de lijn volgt, ook wat ernaast', () => {
    for (const id of IDS) { const { v, gedaan } = vel(); v.zet(id, 1); trek(v, TECHNIEK[id].halen(1)[0], 1, 18); assert.deepStrictEqual(gedaan, [0], id); }
  });
  it('telt niets als je halverwege loslaat, ergens anders begint of een hoek afsnijdt', () => {
    for (const id of IDS) { const { v, gedaan } = vel(), h = TECHNIEK[id].halen(1)[0]; v.zet(id, 1); assert.strictEqual(trek(v, h, .5), false); assert.strictEqual(trek(v, h, 1, 120), 'mis'); assert.deepStrictEqual(gedaan, [], id); }
    const { v, gedaan } = vel(), h = TECHNIEK.redirect.halen()[0]; v.zet('redirect', 1); trek(v, [h[0], h.at(-1)]); assert.deepStrictEqual(gedaan, []);
  });
  it('wil bij Flurry of Blows elke haal op volgorde', () => {
    const { v, gedaan } = vel(), h = TECHNIEK.flurry.halen(3); v.zet('flurry', 3); assert.strictEqual(trek(v, h[1]), 'mis');
    for (const x of h) trek(v, x); assert.deepStrictEqual(gedaan, [0, 1, 2]); assert.strictEqual(trek(v, h[0]), 'mis', 'klaar is klaar');
  });
  it('stuurt pas na de laatste haal, en nooit bij oefenen', () => {
    const f = lees('public', 'js', 'inktrol.js').match(/async function _gehaald[\s\S]*?\n}/)[0];
    const slot = f.indexOf('slagen - 1) return'); assert.ok(slot > 0 && slot < f.indexOf('api.post')); assert.match(f, /if \(geef\) \{[\s\S]*api\.post/); assert.match(lees('public', 'js', 'inktrol.js'), /const mag = \(\) => !_oefen && /);
  });
  it('geeft een techniek geen tweede knop op het blad', () => assert.match(lees('public', 'js', 'klassekracht.js'), /_actiesHtml\(k, k\.acties\.filter\(a => [^)]*!a\.inkt\b/));
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-ir-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('De inktrol op de server', () => {
  let server, io, dm, inlog; const id = {};
  const van = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht.klassen[0];
  const actie = async (wie, a) => (await van(wie)).acties.find(x => x.id === a), over = async (wie) => (await van(wie)).bronnen[0].over;
  const doe = (wie, a) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'monk', actie: a }, dm);
  const noem = (namen, als = dm, wie = 'jong') => req(server, 'PUT', `/api/characters/${id[wie]}/klassekracht/inktrol`, { namen }, als);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); };
    await maak('jong', { klasse: 'Monk', level: 3, dex: 16, wis: 14 }); await maak('oud', { klasse: 'Monk', level: 18, dex: 20, wis: 16 }); await maak('bard', { klasse: 'Bard', level: 5 });
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    inlog = (wie) => req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id[wie], password: pw }).then(r => r.cookie);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('toont wat je op jouw level kunt', async () => {
    assert.deepStrictEqual((await van('jong')).acties.filter(a => a.inkt).map(a => a.id).sort(), ['deflect', 'flurry', 'metabolism', 'patient', 'redirect', 'step']);
    assert.strictEqual((await van('oud')).acties.filter(a => a.inkt).length, 9);
    assert.deepStrictEqual([(await actie('jong', 'flurry')).inkt.slagen, (await actie('oud', 'flurry')).inkt.slagen], [2, 3]);
    assert.deepStrictEqual([(await actie('jong', 'deflect')).formule, (await actie('oud', 'redirect')).formule], ['1d10+6', '2d12+5']);
  });
  it('rolt Deflect Attacks zonder dat het iets kost', async () => { const r = await doe('jong', 'deflect'); assert.ok(r.body.uitkomst.getal >= 7 && r.body.uitkomst.getal <= 16); assert.strictEqual(await over('jong'), 3); });
  it('geeft bij Patient Defense pas vanaf level 10 Temporary HP', async () => {
    assert.ok(!(await doe('jong', 'patient')).body.uitkomst.getal); assert.strictEqual(await over('jong'), 2);
    const g = (await doe('oud', 'patient')).body.uitkomst.getal; assert.ok(g >= 2 && g <= 24);
    assert.strictEqual((await req(server, 'GET', `/api/player-hp/${id.oud}`, null, dm)).body.temp, g);
  });
  it('vraagt drie Focus Points voor Superior Defense, en laat hem lopen', async () => { const voor = await over('oud'); assert.strictEqual((await doe('oud', 'superior')).status, 200); assert.strictEqual(await over('oud'), voor - 3); assert.strictEqual((await doe('oud', 'superior')).status, 409); });
  it('onthoudt je eigen naam, en alleen de jouwe', async () => {
    assert.strictEqual((await noem({ step: '  De   vallende kraanvogel ' }, await inlog('jong'))).status, 200); assert.strictEqual((await actie('jong', 'step')).inkt.eigen, 'De vallende kraanvogel');
    assert.strictEqual((await noem({ step: 'X' }, await inlog('bard'))).status, 403); assert.strictEqual((await noem({ step: 'X' }, dm, 'bard')).status, 409);
    assert.deepStrictEqual([(await noem({ toString: 'x' })).status, (await noem(null)).status], [400, 400]);
    await noem({ step: 'a'.repeat(90) }); assert.strictEqual((await actie('jong', 'step')).inkt.eigen.length, 40); await noem({ step: ' ' }); assert.strictEqual((await actie('jong', 'step')).inkt.eigen, '');
  });
});
