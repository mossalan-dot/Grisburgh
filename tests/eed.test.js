// De Eed van de Paladin: licht vangen, licht geven, en pas als het lukt kost het iets.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const ED = require('../lib/eed'), KK = require('../lib/klassekrachten');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
class Pad { constructor(d) { this.d = d; } }
const geschreven = [];
const ctx = () => new Proxy({}, { get: (_, k) => (k === 'fillText' ? (t) => geschreven.push(t) : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true });
const doek = () => ({ width: 0, height: 0, clientWidth: 800, clientHeight: 800, isConnected: true, getContext: ctx, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 800 }) });
const c = { window: {}, document: { getElementById: () => null, createElement: doek }, Path2D: Pad, Image: class {}, performance: { now: () => 0 }, setTimeout, clearTimeout, cancelAnimationFrame() {}, requestAnimationFrame: () => 0, console };
vm.runInNewContext(`const R = (() => { ${kaal('raam.js')}\nreturn { EDEN, eedVan, figuur, rand, omtrek, top, DING, schilder }; })();
const L = (() => { ${kaal('licht.js')}\nreturn { maakGebaar, ruiten, ZON, WAPEN, SOORTEN }; })();
const K = (() => { const { DING, EDEN, schilder, tint = (h) => 'rgb(1,2,3)', top } = R, ruis = () => .5, { maakGebaar, SCHAAL = [0, 151], WAPEN, ZON } = L, slag = () => {}, speel = () => {}, toon = () => {}, vlaag = () => {}; ${kaal('kapel.js')}\nreturn { maakKapel, KLANK }; })();
this.R = R; this.L = L; this.K = K;`, c);
const { R, L, K } = c;

describe('Het raam', () => {
  it('heeft voor elke Paladin-subclass uit de app een eigen raam', () => {
    const subs = Object.keys(require('../bronnen/class-progression.json').classes.Paladin.subclasses), ids = subs.map(R.eedVan);
    assert.ok(subs.length >= 10); assert.ok(!ids.includes('geen'), subs[ids.indexOf('geen')]); assert.strictEqual(new Set(ids).size, subs.length); assert.strictEqual(R.eedVan('Oath of de Pannenkoek'), 'geen');
    assert.deepStrictEqual(Object.keys(R.EDEN).sort(), [...ED.RAMEN].sort()); for (const w of ED.WAPENS) assert.ok(R.DING[w], w);
  });
  it('tekent elke figuur heel, in rust en in zijn gebaar', () => { for (const id of Object.keys(R.EDEN)) for (const t of [0, .5, 1]) { const f = R.figuur(id, t); assert.ok(f.length > 24, id); for (const p of f) { assert.match(p.d, /^M/); assert.match(p.k, /^#[0-9a-f]{6}$/i, `${id}: ${p.k}`); assert.doesNotMatch(p.d + (p.i || ''), /NaN|undefined/); if (p.m?.o) assert.ok(p.m.o.every(Number.isFinite), id); } } });
  it('beweegt echt: bij elke eed gaat er een hand omhoog', () => { for (const id of Object.keys(R.EDEN)) { const hoog = (t) => Math.min(...R.figuur(id, t).filter(p => p.d.startsWith('M-2.5 0a')).map(p => p.m.o[1])); assert.ok(hoog(1) < hoog(0) - 6, id); } });
  it('heeft twintig randruiten, een per level, van onder naar boven', () => { const r = R.rand(), y = r.map(p => p.reduce((s, q) => s + q[1], 0) / p.length); assert.strictEqual(r.length, 20); for (let i = 2; i < 20; i++) assert.ok(y[i] < y[i - 2]); });
});

// Speelt een gebaar met een eigen vinger.
const doe = (g, pad, sec = .8, los = true) => { const n = Math.ceil(sec / .016); g.neer(pad[0]); for (let i = 1; i <= n && !g.s.klaar; i++) { const u = i / n * (pad.length - 1), j = Math.min(pad.length - 2, Math.floor(u)), f = u - j; g.tik(.016); g.trek([0, 1].map(k => pad[j][k] + (pad[j + 1][k] - pad[j][k]) * f)); } if (los) g.losser(); return g.s.klaar; };
const tik = (g, sec) => { for (let t = 0; t < sec; t += .016) g.tik(.016); };
describe('De gebaren', () => {
  it('kunnen zichzelf voordoen, ook in een halve tijd', () => { for (const id of ['smite', 'handen', 'kracht']) for (const deel of [1, .5]) for (const n of [2, 3, 6, 11]) { const g = L.maakGebaar(id, { n, max: 40, leden: 3, wie: 1, wil: n, plaats: i => [i * 28, 176] }); g.speel(g.duur * deel); let t = 0; while (!g.s.klaar && t < 6) { g.tik(.016); t += .016; } assert.ok(g.s.klaar, `${id} ${n} ${deel}`); if (id === 'handen') { assert.strictEqual(g.s.n, n); assert.strictEqual(g.s.wie, 1); } } });
  it('smiten vraagt elke ruit én je wapen, in welke volgorde ook', () => {
    const r = L.ruiten(4); assert.strictEqual(r.length, 4); assert.ok(doe(L.maakGebaar('smite', { n: 4 }), [L.ZON, ...r, L.WAPEN])); assert.ok(doe(L.maakGebaar('smite', { n: 4 }), [L.ZON, r[1], r[0], r[2], r[3], L.WAPEN]));
    assert.ok(!doe(L.maakGebaar('smite', { n: 4 }), [L.ZON, r[0], r[1], r[2], L.WAPEN]), 'een ruit overslaan'); assert.ok(!doe(L.maakGebaar('smite', { n: 4 }), [L.ZON, ...r]), 'niet bij het wapen'); assert.ok(!doe(L.maakGebaar('smite', { n: 4 }), [[40, 120], ...r, L.WAPEN]), 'zonder de zon');
  });
  it('mist geen ruit als je vinger er snel overheen schiet', () => { const r = L.ruiten(3), g = L.maakGebaar('smite', { n: 3 }); g.neer(L.ZON); const over = (a, b) => b.map((v, i) => v + (v - a[i]) * .3); let van = L.ZON; for (const p of r) { const q = over(van, p); g.trek(q); van = q; } assert.strictEqual(g.s.pad.length, 3); });
  it('laat gevangen licht weer doven als je loslaat', () => { const r = L.ruiten(3), g = L.maakGebaar('smite', { n: 3 }); doe(g, [L.ZON, r[0], r[1]]); assert.strictEqual(g.s.pad.length, 2); tik(g, 1); assert.strictEqual(g.s.pad.length, 2); tik(g, 2.5); assert.strictEqual(g.s.pad.length, 0); });
  it('geeft bij Lay on Hands nooit meer dan mag, en niets aan wie niets mist', () => {
    const maak = () => L.maakGebaar('handen', { max: i => [7, 0][i], leden: 2, plaats: i => [i * 28, 176] }); let g = maak(); g.neer([0, 176]); tik(g, 6); assert.strictEqual(g.s.n, 7); g.losser(); assert.ok(g.s.klaar); g = maak(); g.neer([28, 176]); tik(g, 3); g.losser(); assert.ok(!g.s.klaar); assert.strictEqual(g.s.wie, 1);
    g = maak(); assert.ok(!g.neer([90, 20])); g = maak(); g.neer([0, 176]); tik(g, .8); const klein = g.s.n; assert.ok(klein >= 2 && klein < 7, `na 0,8 s: ${klein}`);
  });
  it('wekt de figuur alleen van onderen helemaal naar boven', () => { assert.ok(doe(L.maakGebaar('kracht'), [[0, 112], [4, 40]])); const g = L.maakGebaar('kracht'); assert.ok(!doe(g, [[0, 112], [0, 80]])); assert.ok(g.s.v > .3); tik(g, 1.5); assert.strictEqual(g.s.v, 0); assert.ok(!doe(L.maakGebaar('kracht'), [[0, 60], [0, 30]])); });
});

describe('De kapel', () => {
  const op = ([x, y]) => ({ clientX: 400 + x * 800 / 210, clientY: (y + 5) * 800 / 210 });
  const maak = (id, o) => { const uit = [], v = K.maakKapel(doek(), { klaar: (i) => uit.push(i) }); v.eed('glory', { level: 9 }); v.voorraad([{ id: 'handen', vol: 1 }]); v.mensen([{ id: 'a', naam: 'A' }, { id: 'b', naam: 'B' }], () => ''); v.schets(.016); v.zet(id, o); v.schets(.016); return { v, uit }; };
  it('meldt een gebaar van je eigen vinger precies één keer', () => { const { v, uit } = maak('smite', { n: 2 }); v.neer(op(L.ZON)); for (const p of [...L.ruiten(2), L.WAPEN]) { v.trek(op(p)); v.schets(.016); } v.los(); for (let i = 0; i < 30; i++) v.schets(.016); assert.deepStrictEqual(uit, ['smite']); });
  it('meldt wat het voordoet, en niets als je alleen kijkt', () => { for (const [id, o] of [['smite', { n: 3 }], ['handen', { max: 9, wil: 5, wie: 0 }], ['kracht', {}]]) { let { v, uit } = maak(id, o); v.speel(); for (let i = 0; i < 260; i++) v.schets(.016); assert.deepStrictEqual(uit, [id]); ({ v, uit } = maak(id, o)); for (let i = 0; i < 260; i++) v.schets(.016); assert.deepStrictEqual(uit, [], id); } });
  it('laat je eigen woorden plaatsmaken voor je party', () => {
    const staat = (id) => { const { v } = maak(id, { n: 2, max: 9 }); v.eed('glory', { woorden: 'Sta op' }); for (let i = 0; i < 90; i++) v.schets(.016); geschreven.length = 0; v.schets(.016); return geschreven.includes('Sta op'); };
    assert.ok(staat('smite')); assert.ok(staat('kracht')); assert.ok(!staat('handen')); assert.ok(!staat('aura'));
  });
  it('verstuurt bij Lay on Hands pas iets na Geef, en bij oefenen nooit', () => {
    const s = lees('public', 'js', 'eed.js'), g = s.match(/async function _gelukt[\s\S]*?\n}/)[0]; assert.match(g, /if \(id === 'handen'\) \{[^\n]*return; \}/); assert.doesNotMatch(g.match(/if \(id === 'handen'\) \{[^\n]*/)[0], /_stuur/); assert.match(g, /geef = \(meteen \|\| !_oefen\) && !_waarom\(\)/); assert.strictEqual((s.match(/api\.post\(/g) || []).length, 1);
  });
  it('geeft de krachten geen tweede knop op het blad', () => assert.strictEqual((lees('public', 'js', 'klassekracht.js').match(/_actiesHtml\(k, k\.acties\.filter\(a => [^)]*!a\.eed\b/g) || []).length, 2));
});

describe('De regels', () => {
  it('geeft nergens twee krachten van een personage dezelfde sleutel', () => {
    const dubbel = []; for (const s of KK.SUBKLASSEN) { const eigen = new Set(KK.KLASSEN[s.klasse].acties.map(a => a.id)); for (const a of s.acties || []) { if (eigen.has(a.id)) dubbel.push(`${s.naam}: ${a.id}`); eigen.add(a.id); } } assert.deepStrictEqual(dubbel, []);
  });
  it('rekent de aura', () => { assert.strictEqual(ED.aura(5, 4), null); assert.deepStrictEqual([ED.aura(6, 4), ED.aura(6, -1).bonus, ED.aura(10, 3).moed, ED.aura(18, 5).feet], [{ bonus: 4, feet: 10, moed: false }, 1, true, 30]); assert.strictEqual(ED.zeven('Oath of Glory', 6), ''); assert.strictEqual(ED.zeven('Oath of Glory', 7), 'Aura of Alacrity'); });
  it('heeft SRD-tekst bij wat in de SRD staat, en bij de rest niets', () => { for (const k of ['handen', 'smite', 'sense', 'abjure', 'sacred', 'aura']) { const t = ED.tekst(k, 20, 'Oath of Devotion'); assert.ok(t.length && t.every(x => /[.]$/.test(x)), k); } assert.deepStrictEqual(ED.tekst('vow', 20), []); assert.match(ED.tekst('sense', 3)[0], /^As a Bonus Action/); });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-ed-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('De Eed op de server', () => {
  let server, io, dm, inlog; const id = {};
  const van = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht;
  const over = async (wie, b) => (await van(wie)).klassen[0].bronnen.find(x => x.key === b).over;
  const kan = (wie, body, als = dm) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'paladin', ...body }, als);
  const zet = (wie, body, als = dm) => req(server, 'PUT', `/api/characters/${id[wie]}/klassekracht/eed`, body, als);
  const hp = async (wie) => (await req(server, 'GET', `/api/player-hp/${id[wie]}`, null, dm)).body;
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); await req(server, 'PATCH', `/api/player-hp/${id[k]}`, { current: 10, max: 30 }, dm); };
    await maak('glorie', { klasse: 'Paladin', subclass: 'Oath of Glory', level: 9, cha: 18 }); await maak('oud', { klasse: 'Paladin', subclass: 'Oath of Devotion', level: 14, cha: 18 }); await maak('bard', { klasse: 'Bard', level: 5 });
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    inlog = (wie) => req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id[wie], password: pw }).then(r => r.cookie);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('smite: een d8 per slotlevel plus een, en een extra tegen een Fiend of Undead', async () => {
    const slot = async (n) => (await van('glorie')).slots[n].used, was = await slot(2);
    const r = await kan('glorie', { actie: 'smite', slot: 2 }); assert.strictEqual(r.body.uitkomst.worpen.length, 3); assert.strictEqual(await slot(2), was + 1); assert.strictEqual((await kan('glorie', { actie: 'smite', slot: 2, fiend: true })).body.uitkomst.worpen.length, 4);
    assert.strictEqual((await kan('glorie', { actie: 'smite-gratis', fiend: true })).body.uitkomst.eed.n, 3); assert.strictEqual((await kan('glorie', { actie: 'smite-gratis' })).status, 409);
  });
  it('Inspiring Smite is geen Divine Smite', async () => { const voor = await over('glorie', 'channel'), slots = JSON.stringify((await van('glorie')).slots), r = await kan('glorie', { actie: 'inspiring', doel: id.bard }); assert.match(r.body.uitkomst.tekst, /Temporary HP/); assert.strictEqual(r.body.uitkomst.formule, '2d8+9'); assert.strictEqual(await over('glorie', 'channel'), voor - 1); assert.strictEqual(JSON.stringify((await van('glorie')).slots), slots); });
  it('Lay on Hands: een conditie kost 5 HP uit de schaal maar geneest niet', async () => {
    const h = await over('oud', 'handen'), r = await kan('oud', { actie: 'handen', doel: id.bard, bedrag: 6, condities: ['Poisoned', 'Stunned', 'Slaperig'] }); assert.strictEqual(r.body.uitkomst.getal, 6); assert.match(r.body.uitkomst.tekst, /niet meer Poisoned, Stunned$/); assert.strictEqual(await over('oud', 'handen'), h - 16); assert.strictEqual((await hp('bard')).current, 16);
    // Alleen een conditie: geen HP erbij, en ook geen vraag over volle HP.
    await req(server, 'PATCH', `/api/player-hp/${id.bard}`, { current: 30 }, dm); const n = await kan('oud', { actie: 'handen', doel: id.bard, bedrag: 0, condities: ['Poisoned'] }); assert.strictEqual(n.status, 200); assert.strictEqual(n.body.uitkomst.getal, null); assert.strictEqual(await over('oud', 'handen'), h - 21);
    assert.strictEqual((await kan('glorie', { actie: 'handen', doel: id.bard, bedrag: 0, condities: ['Stunned'] })).status, 400, 'dat kan pas op level 14'); assert.strictEqual((await kan('oud', { actie: 'handen', doel: id.bard, bedrag: h, condities: ['Poisoned'], toch: true })).status, 409);
  });
  it('zegt wat iemand nog mist', async () => { const l = (await van('oud')).klassen[0].eed.leden; assert.strictEqual(l.find(x => x.id === id.bard).mist, 0); assert.strictEqual(l.find(x => x.id === id.oud).mist, 20); });
  it('Abjure Foes komt op level 9 met zijn save', async () => { const r = await kan('glorie', { actie: 'abjure' }); assert.match(r.body.uitkomst.tekst, /Tot 4 wezens.*DC 16/); });
  it('bewaart raam, wapen en woorden, en alleen voor jezelf', async () => {
    assert.strictEqual((await zet('oud', { raam: 'crown', wapen: 'bijl', woorden: `  Ik   ${'a'.repeat(99)}` }, await inlog('oud'))).status, 200); const e = (await van('oud')).klassen[0].eed; assert.deepStrictEqual([e.raam, e.wapen, e.woorden.length, e.woorden.slice(0, 4)], ['crown', 'bijl', 70, 'Ik a']);
    await zet('oud', { raam: '' }); assert.deepStrictEqual([(await van('oud')).klassen[0].eed.raam, (await van('oud')).klassen[0].eed.wapen], ['', 'bijl']); assert.deepStrictEqual([(await zet('oud', { raam: 'x' })).status, (await zet('oud', { wapen: 'toString' })).status, (await zet('bard', { wapen: 'bijl' })).status, (await zet('oud', { wapen: 'bijl' }, await inlog('bard'))).status], [400, 400, 409, 403]);
  });
});
