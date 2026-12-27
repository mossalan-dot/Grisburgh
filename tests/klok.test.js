// De klokkentoren van de Cleric: een slinger die je echt moet luiden, een toren voor elk
// domein, en Channel Divinity op de server (met het verdelen van Preserve Life).
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const KL = require('../lib/klok'), KK = require('../lib/klassekrachten');
const DOMEINEN = Object.keys(require('../bronnen/class-progression.json').classes.Cleric.subclasses);
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
let geteld = 0;
const pen = () => new Proxy({}, { set: () => true, get: (o, k) => (...a) => { geteld++; for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${String(k)}(${a})`); return { addColorStop(q, kl) { assert.match(kl, /^(#[0-9a-f]{6}([0-9a-f]{2})?|rgba?\(.+\))$/); } }; } });
const c = { window: {}, console, Path2D: class {}, document: { createElement: () => ({ width: 0, height: 0, getContext: pen }) } };
vm.runInNewContext(`${kaal('dobbel-subklassen.js')}
const W = (() => { ${kaal('subklasse.js')}\nreturn { meng, stijl, zoek }; })(); const { meng, stijl, zoek } = W;
const T = (() => { ${kaal('toren.js')}\nreturn { TORENS, toren, ondode, ONDOOD, klok, uitzicht, wijd }; })();
const S = (() => { ${kaal('klokspel.js')}\nreturn { maakKlok, AANSLAG, TOP }; })();
this.uit = { T, S };`, c);
const { T, S } = c.uit;
/** Luid tot hij klaar is. `wanneer` krijgt de klok en het beeldnummer. */
function luid(nodig, wanneer, { max = 40, opgang = false } = {}) {
  const K = S.maakKlok(nodig), slagen = []; if (opgang) K.opgang();
  for (let i = 0; i < max * 60 && !K.klaar; i++) { if (wanneer(K, i)) K.trek(); if (K.stap(1 / 60) === 'slag') slagen.push(K.tijd); assert.ok(Math.abs(K.h) < 1.6, 'hij gaat nooit over de kop'); }
  return { K, slagen };
}

describe('De slinger', () => {
  it('wie meetrekt luidt elke Channel Divinity binnen acht tellen', () => { for (const n of [1, 2, 3, 4]) { const { K, slagen } = luid(n, K => K.nu()); assert.ok(K.klaar && K.tijd < 8, `${n}: ${K.tijd}`); assert.strictEqual(slagen.length, n); assert.ok(slagen[0] > 1.5, 'de eerste ruk is nooit genoeg'); for (let i = 1; i < slagen.length; i++) assert.ok(slagen[i] - slagen[i - 1] > .5); } });
  it('ook wie wat laat reageert krijgt hem rond', () => { for (const laat of [6, 12, 18]) { let af = 0; const { K } = luid(3, K => { if (K.nu() && !af) af = laat; return af && --af === 0; }); assert.ok(K.klaar && K.tijd < 15, `${laat}: ${K.tijd}`); } });
  it('wie altijd tegentrekt hoort nooit iets, en zonder touw staat hij stil', () => { const { K, slagen } = luid(3, K => K.hoogte() < .1 || K.v < 0); assert.ok(!K.klaar && !slagen.length); const { K: Q } = luid(1, () => false, { max: 5 }); assert.strictEqual(Q.h, 0); });
  it('het touw zegt wat je deed', () => { const K = S.maakKlok(1); assert.strictEqual(K.trek(), 'mee'); assert.strictEqual(K.trek(), '', 'twee keer tegelijk telt niet'); for (let i = 0; i < 300 && K.v > -.5; i++) K.stap(1 / 60); assert.strictEqual(K.trek(), 'tegen'); });
  it('luidt zichzelf, klinkt na zonder te tellen en hangt daarna stil', () => { const { K, slagen } = luid(4, () => false, { opgang: true, max: 8 }); assert.ok(K.klaar && slagen[0] < 1); K.opnieuw(3, true); let na = 0; for (let i = 0; i < 60 * 12; i++) if (K.stap(1 / 60) === 'na') na++; assert.ok(na >= 1 && na < 5, na); assert.strictEqual(K.geteld, 0); assert.ok(K.hoogte() < .05, K.hoogte()); });
});

describe('Elk domein heeft een eigen toren', () => {
  it('met een eigen klok, teken en licht', () => { assert.ok(DOMEINEN.length >= 14); const t = DOMEINEN.map(T.toren), ids = t.map(x => x.id); assert.ok(ids.every(Boolean), ids.join()); assert.strictEqual(new Set(ids).size, ids.length); for (const k of ['teken', 'id']) assert.strictEqual(new Set(T.TORENS.map(x => x[k])).size, T.TORENS.length, k); for (const x of T.TORENS) { const som = [1, 3, 5].reduce((n, i) => n + parseInt(x.licht.slice(i, i + 2), 16), 0); assert.ok(som > 480, `${x.id} gloeit niet`); assert.ok(x.f >= 90 && x.f <= 280); } });
  it('kent ook de domeinen van de dobbelstenen, en een zelfverzonnen domein valt niet om', () => { const eigen = c.window; for (const n of ['Blood', 'Moon', 'Solidarity', 'Strength', 'Ambition', 'Zeal', 'Protection', 'City']) assert.ok(T.toren(`${n} Domain`).id, n); assert.strictEqual(T.toren('').id, ''); assert.strictEqual(T.toren('Kaas Domain').id, ''); assert.ok(eigen); });
  it('wordt helemaal geschilderd, breed en smal', () => { const z = () => { let n = 5; return () => (n = (n * 16807) % 2147483647) / 2147483647; }; for (const D of [...T.TORENS, T.toren('')]) for (const b of [340, 700]) { geteld = 0; const g = T.uitzicht(D, z(), b, 400); assert.ok(g.lucht && g.land && g.boog); assert.ok(geteld > 2500, `${D.id}: ${geteld}`); assert.ok(T.wijd(g.r) < g.r); T.klok(pen(), D, { klepel: .2, gloed: .5, pad: {} }); } });
  it('de ondoden lopen en vluchten', () => { for (const s of T.ONDOOD) for (const weg of [0, 1]) { geteld = 0; T.ondode(pen(), s, 1.4, weg, '#000000', '#ffffff', '#ffffff'); assert.ok(geteld > 8, s); } });
  it('elk weer heeft een gang, elke versiering een tekenaar', () => { const k = lees('public', 'js', 'klok.js'), t = lees('public', 'js', 'toren.js'), gang = k.slice(k.indexOf('const GANG'), k.indexOf('};', k.indexOf('const GANG'))), om = t.slice(t.indexOf('const OM =')); for (const D of T.TORENS) { assert.match(gang, new RegExp(`\\b${D.weer}: \\[`), D.weer); if (D.om) assert.match(om, new RegExp(`^  ${D.om}: `, 'm'), D.om); } });
});

describe('De regels op de server', () => {
  it('knipt de SRD-tekst per effect', () => { const s = KL.tekst('spark-heal', '', 3)[0].tekst, t = KL.tekst('turn-undead', '', 3); assert.match(s, /^As a Magic action, you point/); assert.match(s, /4d8\)\.$/); assert.doesNotMatch(s, /Turn Undead/); assert.match(t[0].tekst, /^As a Magic action, you present/); assert.doesNotMatch(t[0].tekst, /\n/); assert.strictEqual(t.length, 1); assert.strictEqual(KL.tekst('turn-undead', '', 5).length, 2); assert.strictEqual(KL.tekst('ingrijpen', '', 20).length, 2); assert.strictEqual(KL.tekst('preserve', 'Preserve Life', 3).length, 1); assert.deepStrictEqual(KL.tekst('wrath', 'Destructive Wrath', 3), []); });
  it('verdeelt alleen over de party, en nooit te veel', () => { const p = [{ id: 'a', naam: 'A' }, { id: 'b', naam: 'B' }]; assert.deepStrictEqual(KL.verdeel({ a: 5, b: '3', x: 9 }, p, 8).map(m => m.hp), [5, 3]); assert.strictEqual(KL.verdeel({ a: 9 }, p, 8), null); assert.strictEqual(KL.verdeel({ a: -5, b: 5 }, p, 8), null); assert.strictEqual(KL.verdeel({}, p, 8), null); assert.strictEqual(KL.verdeel({ x: 3 }, p, 8), null); assert.deepStrictEqual([KL.ruimte(10, 30), KL.ruimte(10, 31, true), KL.ruimte(20, 30, true), KL.ruimte(3, null)], [20, 5, 0, null]); });
  it('elk domein heeft een Channel Divinity om te luiden', () => { for (const s of DOMEINEN) { const l = KK.definitie('cleric', { subclass: s, wis: 16 }).acties.filter(a => a.sub && a.bron === 'channel'); assert.ok(l.length, s); assert.ok(l.every(a => a.klok), s); for (const a of l) { assert.ok(!a.regel || a.regel(5, { wis: 16 }).length > 5); assert.ok(!a.formule || a.formule(5, { wis: 16 })); } } });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-kl-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('Channel Divinity luiden', () => {
  let server, io, dm; const id = {}, tafel = [];
  const doe = (wie, actie, b = {}) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'cleric', actie, ...b }, dm);
  const kracht = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht.klassen.find(k => k.id === 'cleric');
  const over = async (wie, k = 'channel') => (await kracht(wie)).bronnen.find(b => b.key === k)?.over;
  const hp = async (wie) => (await kracht('leven')).klok.leden.find(p => p.id === id[wie]);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    const to = io.to.bind(io); io.to = (k) => { const kamer = to(k); if (String(k).startsWith('display:')) { const e = kamer.emit.bind(kamer); kamer.emit = (n, d) => { if (n === 'klasse:display') tafel.push(d); return e(n, d); }; } return kamer; };
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof, van) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); if (van) { const f = path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), d = JSON.parse(fs.readFileSync(f, 'utf8')); d.playerHp = { ...d.playerHp, [id[k]]: { current: van, max: 40 } }; fs.writeFileSync(f, JSON.stringify(d)); } };
    await maak('leven', { klasse: 'Cleric', subclass: 'Life Domain', level: 18, wis: 16 }, 10); await maak('maat', { klasse: 'Fighter', level: 5 }, 4); await maak('vrede', { klasse: 'Cleric', subclass: 'Peace Domain', level: 3, wis: 16 }, 30); await maak('dood', { klasse: 'Cleric', subclass: 'Death Domain', level: 10, wis: 8 }); await maak('groen', { klasse: 'Cleric', subclass: 'Life Domain', level: 1, wis: 12 }); await maak('oud', { klasse: 'Cleric', level: 18, wis: 16 });
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('level 1 heeft nog geen klok', async () => { const r = await req(server, 'GET', `/api/characters/${id.groen}/klassekracht`, null, dm); assert.ok(!r.body.kracht?.klassen?.some(k => k.klok));  assert.strictEqual((await doe('groen', 'turn-undead')).status, 409); });
  it('Turn Undead rolt vanaf level 5 Sear Undead, en kost één use', async () => { const u = (await doe('leven', 'turn-undead')).body.uitkomst; assert.strictEqual(u.worpen.length, 3); assert.match(u.tekst, /Wisdom save DC \d+.*Radiant met Sear Undead/); assert.strictEqual(await over('leven'), 3); assert.deepStrictEqual(tafel.at(-1).klok, { id: 'turn-undead', slagen: 3, schade: '', mensen: [] }); assert.strictEqual(tafel.at(-1).pad, 'Life Domain'); const v = (await doe('vrede', 'turn-undead')).body.uitkomst; assert.strictEqual(v.worpen, null); assert.strictEqual(v.getal, null); const z = (await doe('dood', 'turn-undead')).body.uitkomst; assert.strictEqual(z.formule, '1d8', 'minstens één d8'); });
  it('Preserve Life gaat over meer mensen voor één use', async () => {
    assert.strictEqual((await hp('maat')).half, 16); assert.strictEqual((await doe('leven', 'preserve', { mensen: { [id.maat]: 91 } })).status, 400); assert.strictEqual((await doe('leven', 'preserve')).status, 400); assert.strictEqual(await over('leven'), 3, 'een weigering kost niets');
    const u = (await doe('leven', 'preserve', { mensen: { [id.maat]: 16, [id.leven]: 10 } })).body.uitkomst; assert.strictEqual(u.getal, 26); assert.strictEqual(await over('leven'), 2); assert.deepStrictEqual([(await hp('maat')).ruimte, (await hp('leven')).ruimte], [20, 20]); assert.deepStrictEqual(tafel.at(-1).klok.mensen.map(m => [m.naam, m.hp]).sort(), [['leven', 10], ['maat', 16]]);
  });
  it('Balm of Peace rolt voor elk apart', async () => { const u = (await doe('vrede', 'balm', { mensen: { [id.maat]: 1, [id.leven]: 1 } })).body.uitkomst; assert.strictEqual(u.worpen.length, 4); assert.ok(u.mensen.every(m => m.hp >= 5 && m.hp <= 15)); });
  it('Divine Spark geneest of doet het soort damage dat je kiest', async () => { const g = (await doe('leven', 'spark-heal', { doel: id.maat })).body.uitkomst; assert.strictEqual(g.worpen.length, 4); assert.strictEqual(tafel.at(-1).klok.mensen[0].naam, 'maat'); const s = (await doe('leven', 'spark-dmg', { keuze: 'Necrotic' })).body.uitkomst; assert.match(s.tekst, /^\d+ Necrotic damage · Constitution save/); assert.strictEqual(tafel.at(-1).klok.schade, 'Necrotic'); assert.strictEqual(await over('leven'), 0); assert.strictEqual((await doe('leven', 'spark-dmg')).status, 409); });
  it('een verzonnen soort damage wordt Radiant, en Touch of Death staat vast', async () => { assert.match((await doe('dood', 'spark-dmg', { keuze: 'Kaas' })).body.uitkomst.tekst, /Radiant damage/); const t = (await doe('dood', 'touch')).body.uitkomst; assert.strictEqual(t.getal, 25); assert.match(t.tekst, /25 Necrotic damage/); });
  it('Divine Intervention heeft zijn eigen use', async () => { assert.strictEqual((await doe('oud', 'ingrijpen', { tekst: 'Raise Dead' })).body.uitkomst.tekst, 'Raise Dead'); assert.strictEqual(await over('oud'), 4); assert.strictEqual(await over('oud', 'ingrijpen'), 0); assert.strictEqual((await doe('oud', 'ingrijpen')).status, 409); assert.strictEqual(await over('vrede', 'ingrijpen'), undefined); });
  it('geeft de dobbelstenen het damagetype als kleur; `soort` is alleen voor een crit', () => { for (const n of ['klok.js', 'eed.js']) { const s = lees('public', 'js', n), g = s.slice(s.indexOf('_dobbel3d?.gooi('), s.indexOf('klaar', s.indexOf('_dobbel3d?.gooi('))); assert.match(g, /kleur: /, n); assert.doesNotMatch(g, /soort: /, n); } });
  it('heeft geen eigen knop op het blad, en leest `pad`', () => { const k = lees('public', 'js', 'klassekracht.js'); assert.strictEqual((k.match(/_actiesHtml\(k, k\.acties\.filter\(a => [^)]*!a\.klok/g) || []).length, 2); const s = lees('public', 'js', 'klok.js'); assert.match(s, /cleric\(\)\.pad\b/); assert.doesNotMatch(s, /cleric\(\)\??\.sub\b/); });
});
