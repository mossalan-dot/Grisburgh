// De rotswand van de Barbarian: een wand die je echt stukslaat, een tekening voor elk pad,
// en op de server wat er bij Rage hoort en ermee weer dooft.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const RO = require('../lib/rots'), KK = require('../lib/klassekrachten');
const PADEN = Object.keys(require('../bronnen/class-progression.json').classes.Barbarian.subclasses);
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export (default )?/gm, '');
const knip = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); const j = s.indexOf(tot, i + van.length); assert.ok(j > i, tot); return s.slice(i, j); };
let geteld = 0;
const pen = (o = {}) => new Proxy(o, { set: () => true, get: (x, k) => (k === 'canvas' ? { width: 700, height: 500 } : (...a) => { geteld++; for (const n of a) if (typeof n === 'number') assert.ok(Number.isFinite(n), `${String(k)}(${a})`); return {}; }) });
const c = { window: {}, console, Path2D: class {}, document: { createElement: () => ({ width: 0, height: 0, getContext: () => pen() }) } };
vm.runInNewContext(`${kaal('dobbel-subklassen.js')}
const W = (() => { ${kaal('subklasse.js')}\nreturn { meng, stijl, zoek }; })(); const { meng, stijl, zoek } = W;
const { lijf } = (() => { ${kaal('landschap.js')}\nreturn { lijf }; })();
const S = (() => { ${kaal('rotsspel.js')}\nreturn { maakRots, scherven, reeks, binnen, GENOEG }; })(); const { reeks } = S;
const G = (() => { ${kaal('grot.js')}\nreturn { PADEN, pad, wand, sein, TEKEN }; })();
this.uit = { S, G };`, c);
const { S, G } = c.uit;
/** Sla om de `rust` tellen. Mik je, dan raak je de plek die gloeit. */
function sla(zaad, rust, mik) { const K = S.maakRots('wand', zaad); let n = 0; while (!K.klaar && n < 60) { for (let i = 0; i < rust * 60; i++) K.stap(1 / 60); const p = mik && K.zwak ? K.zwak : { x: .08, y: .5 }; K.sla(p.x, p.y); n++; } return n; }
const opp = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0) / 2);

describe('De wand', () => {
  it('de scherven passen precies in elkaar', () => { const l = S.scherven('wand', 3); assert.ok(Math.abs(l.reduce((n, x) => n + opp(x.pad), 0) - 2.1) < .02); const per = new Map(l.map(x => [x.i, x])); for (const x of l) for (const e of x.randen) if (e.buur >= 0) { const t = per.get(e.buur).randen.find(q => q.buur === x.i); assert.ok(t, 'een buur kent je terug'); assert.strictEqual(t.lijn.length, e.lijn.length); const om = [...t.lijn].reverse(); e.lijn.forEach((q, i) => assert.ok(Math.hypot(q[0] - om[i][0], q[1] - om[i][1]) < .004, 'van beide kanten dezelfde rand')); } });
  it('wie woest slaat is er sneller doorheen dan wie treuzelt', () => { for (let z = 0; z < 25; z++) { const snel = sla(z, .2, true), traag = sla(z, 1.2, false); assert.ok(snel >= 4 && snel <= 8, `${z}: ${snel}`); assert.ok(traag > snel && traag <= 20, `${z}: ${traag}`); } });
  it('raak je de plek die gloeit, dan telt de klap zwaarder', () => { const doe = (mis) => { const K = S.maakRots('wand', 5); K.sla(0, .5); const z = K.zwak, was = K.voortgang(); K.zwak = mis ? null : z; const u = K.sla(z.x, z.y); assert.strictEqual(u.raak, !mis); return K.voortgang() - was; }; assert.ok(doe(false) > doe(true) * 1.2); });
  it('woede zakt weg als je ophoudt, en een klap in de hoek telt toch', () => { const K = S.maakRots('wand', 2); K.sla(-1, .95); assert.ok(K.voortgang() > 0); const w = K.woede; assert.ok(w > 0); for (let i = 0; i < 300; i++) K.stap(1 / 60); assert.strictEqual(K.woede, 0); });
  it('breekt zichzelf open binnen drie tellen, en blijft daarna open', () => { for (let z = 0; z < 25; z++) { const K = S.maakRots('wand', z); K.auto = true; for (let i = 0; i < 180 && !K.klaar; i++) { const p = K.stap(1 / 60); if (p) { assert.ok(S.binnen('wand', p.x, p.y, 1.6)); K.sla(p.x, p.y); } } assert.ok(K.klaar, `${z}`); assert.ok(K.cellen.every(x => x.weg === x.kern)); assert.strictEqual(K.sla(0, .5).door, false); } });
  it('een steen vraagt om uithalen: vol is raak, een tikje niet', () => { const doe = (tel) => { const K = S.maakRots('blok', 'x'); let n = 0; while (!K.klaar && n < 20) { K.houd(); for (let i = 0; i < tel * 60; i++) K.stap(1 / 60); K.los(0, .53); n++; } return n; }; assert.strictEqual(doe(1.1), 1); assert.ok(doe(.05) >= 4); assert.ok(doe(3.2) > 1, 'te lang vasthouden maakt moe'); assert.strictEqual(S.maakRots('blok', 1).los(0, .5), null, 'loslaten zonder uithalen'); });
  it('dezelfde wand op tafel als bij de speler', () => { const a = S.scherven('wand', 'pc'), b = S.scherven('wand', 'pc'); assert.deepStrictEqual(a[40].pad, b[40].pad); assert.notDeepStrictEqual(a[40].pad, S.scherven('wand', 'pd')[40].pad); });
});

describe('Elk pad heeft een eigen rotstekening', () => {
  it('met een eigen figuur, steen en vuur', () => { assert.ok(PADEN.length >= 11); const l = PADEN.map(G.pad), ids = l.map(p => p.id); assert.strictEqual(new Set(ids).size, ids.length, ids.join()); assert.ok(!ids.includes('jager')); for (const k of ['rots', 'gloed']) assert.strictEqual(new Set(l.map(p => p[k])).size, l.length, k); });
  it('een zelfverzonnen pad krijgt de jager', () => { assert.strictEqual(G.pad('Path of the Theepot').id, 'jager'); assert.strictEqual(G.pad('').id, 'jager'); assert.strictEqual(G.pad('Path of Wild Magic').id, 'wild'); assert.strictEqual(G.pad('Path of the Wild Heart').id, 'hart'); });
  it('wordt helemaal geschilderd, breed en smal, stil en levend', () => { for (const P of [...G.PADEN, G.pad('')]) { for (const b of [380, 800]) { geteld = 0; G.wand(b, 480, P, 1); assert.ok(geteld > 1500, P.id); } geteld = 0; P.schilder(pen({ globalAlpha: 1 }), 2.3, 1, ''); assert.ok(geteld > 15, P.id); } });
  it('elke klap heeft een teken op zijn steen', () => { const zonder = PADEN.flatMap(s => KK.definitie('barbarian', { subclass: s, str: 16, con: 14 }).acties).filter(a => a.rots && !a.bijRage && !G.TEKEN[a.id]).map(a => a.id); assert.deepStrictEqual(zonder, []); for (const id of [...Object.keys(G.TEKEN), 'wilds']) { geteld = 0; G.sein(pen(), id, G.pad('')); assert.ok(geteld > 2, id); } });
});

describe('De regels', () => {
  it('Brutal Strike: één effect vanaf 9, twee vanaf 17', () => { assert.strictEqual(RO.kies(['forceful'], 8), null); assert.deepStrictEqual(RO.kies(['forceful'], 9).map(e => e.id), ['forceful']); assert.strictEqual(RO.kies(['staggering'], 9), null); assert.strictEqual(RO.kies(['forceful', 'hamstring'], 13), null); assert.strictEqual(RO.kies(['forceful', 'sundering'], 17).length, 2); assert.strictEqual(RO.kies([], 17), null); assert.strictEqual(RO.kies(['forceful', 'forceful'], 9).length, 1); });
  it('elk pad heeft iets aan de wand', () => { for (const s of PADEN) { const l = KK.definitie('barbarian', { subclass: s, str: 16, con: 14 }).acties.filter(a => a.sub && a.rots); assert.ok(l.length, s); } assert.strictEqual(RO.SURGE.length, 8); });
  it('de tekst is heel en komt uit de SRD', () => { const t = RO.tekst(13); assert.deepStrictEqual(t.map(x => x.naam), ['Rage', 'Reckless Attack', 'Brutal Strike', 'Improved Brutal Strike']); for (const x of t) { assert.ok(x.tekst.length > 150, x.naam); assert.doesNotMatch(x.tekst, /[a-z]- [a-z]|\*\*/); } assert.strictEqual(RO.tekst(1).length, 1); });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-ro-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('In Rage aan tafel', () => {
  let server, io, dm; const id = {}, tafel = [];
  const post = (wie, pad, b = {}) => req(server, 'POST', `/api/characters/${id[wie]}/${pad}`, b, dm), doe = (wie, actie, b = {}) => post(wie, 'klassekracht', { klasse: 'barbarian', actie, ...b });
  const rage = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/rage`, null, dm)).body.rage, kracht = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht?.klassen.find(k => k.id === 'barbarian');
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    const to = io.to.bind(io); io.to = (k) => { const kamer = to(k); if (String(k).startsWith('display:')) { const e = kamer.emit.bind(kamer); kamer.emit = (n, d) => { tafel.push([n, d]); return e(n, d); }; } return kamer; };
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    for (const [k, subclass, level] of [['hart', 'Path of the Wild Heart', 3], ['wild', 'Path of Wild Magic', 3], ['woest', 'Path of the Berserker', 17], ['reus', 'Path of the Giant', 14], ['storm', 'Path of the Storm Herald', 10], ['jong', '', 1]]) { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, { klasse: 'Barbarian', subclass, level, str: 18, con: 14 }, dm); }
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('zonder pad op level 1 is er een wand, maar geen los blok met klappen', async () => { const r = await rage('jong'); assert.strictEqual(r.pad, ''); assert.strictEqual(r.tekst.length, 1); assert.strictEqual(await kracht('jong'), undefined); });
  it('je dier loopt zolang je raast, en dooft mee', async () => {
    assert.strictEqual((await post('hart', 'rage', { keuze: 'Eagle' })).status, 200); const [n, d] = tafel.at(-1); assert.strictEqual(n, 'rage:display'); assert.deepStrictEqual([d.pad, d.keuze], ['Path of the Wild Heart', 'Eagle']);
    assert.strictEqual((await doe('hart', 'wilds', { keuze: 'Kip' })).status, 400); assert.strictEqual((await doe('hart', 'wilds', { keuze: 'Eagle' })).status, 200); const m = tafel.at(-1)[1]; assert.strictEqual(m.bijRage, true); assert.strictEqual(m.rots.keuze, 'Eagle');
    assert.strictEqual((await kracht('hart')).actief[0].tekst, 'Eagle'); await post('hart', 'rage/einde'); assert.deepStrictEqual((await kracht('hart')).actief, []);
  });
  it('Wild Surge rolt een d8 en vertelt wat dat is', async () => { for (let i = 0; i < 6; i++) { const u = (await doe('wild', 'wildsurge')).body.uitkomst; assert.ok(u.getal >= 1 && u.getal <= 8); assert.strictEqual(u.tekst, RO.SURGE[u.getal - 1]); } });
  it('Brutal Strike rolt 2d10 op level 17, en wil een effect', async () => { assert.strictEqual((await doe('woest', 'brutal')).status, 409); assert.strictEqual((await doe('hart', 'brutal', { trucs: ['forceful'] })).status, 409); const u = (await doe('woest', 'brutal', { trucs: ['forceful', 'sundering'] })).body.uitkomst; assert.strictEqual(u.worpen.length, 2); assert.match(u.tekst, /^Forceful Blow: .* · Sundering Blow: /); });
  it('Intimidating Presence komt terug voor een use van Rage', async () => {
    const vrees = async () => (await kracht('woest')).acties.find(a => a.id === 'vrees'); assert.deepStrictEqual([(await vrees()).beschikbaar, (await vrees()).kostRage], [true, false]); assert.match((await doe('woest', 'vrees')).body.uitkomst.tekst, /save DC 18/); assert.strictEqual((await rage('woest')).over, 6);
    assert.strictEqual((await vrees()).kostRage, true); assert.match((await doe('woest', 'vrees')).body.uitkomst.tekst, /kostte een Rage/); assert.strictEqual((await rage('woest')).over, 5); for (let i = 0; i < 5; i++) await doe('woest', 'vrees'); assert.strictEqual((await rage('woest')).over, 0); assert.strictEqual((await doe('woest', 'vrees')).status, 409);
  });
  it('Elemental Cleaver en Storm Aura volgen je keuze', async () => {
    const u = (await doe('reus', 'cleaver', { keuze: 'Cold' })).body.uitkomst; assert.strictEqual(u.worpen.length, 2); assert.match(u.tekst, /^\d+ Cold damage$/); assert.strictEqual(tafel.at(-1)[1].rots.schade, 'Cold');
    const zee = (await doe('storm', 'aura', { keuze: 'Sea' })).body.uitkomst; assert.strictEqual(zee.worpen.length, 2); assert.match(zee.tekst, /Lightning, Dexterity save DC 14/); const zand = (await doe('storm', 'aura', { keuze: 'Desert' })).body.uitkomst; assert.deepStrictEqual([zand.getal, zand.worpen], [4, null]);
  });
});

describe('Op het scherm', () => {
  it('Rage op je blad opent de wand, en de klappen krijgen geen dubbele knop', () => {
    const r = lees('public', 'js', 'rage.js'), k = lees('public', 'js', 'klassekracht.js'); assert.match(knip(r, "querySelectorAll('[data-rage]')", ');\n'), /'aan' \? _wand\(\)/); const h = knip(k, 'function _klasseHtml', '\n}'); assert.strictEqual((h.match(/!a\.rots/g) || []).length, 3); assert.match(h, /k\.rots \? _rotsHtml\(k\)/);
  });
  it('er gaat pas iets de deur uit als de wand valt', () => { const s = lees('public', 'js', 'rots.js'); assert.match(knip(s, 'function _slaWand', '\n'), /if \(uit\.door\) _inRage\(\)/); assert.match(knip(s, 'function _slaSteen', '\n'), /if \(uit\.door\) _doeActie\(\)/); assert.strictEqual((s.match(/_inRage\(\)/g) || []).length, 2); assert.strictEqual((s.match(/_doeActie\(\)/g) || []).length, 2); });
  it('het tafelscherm speelt de wand, en wat erbij hoort schuift aan', () => { const s = lees('public', 'js', 'rots.js'), m = knip(s, 'export async function moment', '\n}'); assert.match(m, /d\.bijRage && _loopt\?\.char === d\.characterId/); assert.match(knip(lees('public', 'js', 'klassekracht.js'), 'if (d.rots)', '\n'), /rots\.moment\(d\)/); assert.match(knip(lees('public', 'js', 'rage.js'), 'function rageDisplay', '\n}'), /rots\.moment\(d\)/); });
});
