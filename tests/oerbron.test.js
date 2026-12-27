// De Bron van de Sorcerer: Metamagic als gebaar, en pas als het lukt kost het iets.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const OB = require('../lib/oerbron'), KK = require('../lib/klassekrachten');
const SPREUKEN = require('../bronnen/spells-2024.json').results, spreuk = (n) => SPREUKEN.find(s => s.name === n);
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = { window: {}, document: { getElementById: () => null }, performance: { now: () => 0 }, setTimeout, clearTimeout, cancelAnimationFrame() {}, requestAnimationFrame: () => 0, console };
// Elk bestand in zijn eigen functie, zoals een module: alle drie hebben ze een eigen `klem`.
vm.runInNewContext(`const G = (() => { ${kaal('gebaren.js')}\nreturn { GEBAREN, maakGebaar, plekVan, vriend, SOORTEN, RUST, TAU, STRAAL, DOEL }; })();
const D = (() => { const { TAU, STRAAL } = G; ${kaal('druppels.js')}\nreturn { KLEUR, afkomst, maakDruppels, maakSchilder, FRAG }; })();
const B = (() => { const { DOEL, GEBAREN, maakGebaar, plekVan, SOORTEN, TAU } = G, { afkomst, KLEUR, maakDruppels, maakSchilder } = D, speel = () => {}, toon = () => {}, vlaag = () => {}; ${kaal('oerbron.js')}\nreturn { maakVeld, teken, KLANK, EIND }; })();
this.G = G; this.D = D; this.B = B;`, c);
const { G, D, B } = c, META = OB.OPTIES.map(o => o.id), IDS = [...META, 'smelten', 'maken', 'surge'];

describe('Metamagic', () => {
  it('heeft tien opties, elk met een gebaar, een teken en dezelfde prijs als de catalogus', () => {
    const prijs = KK.KLASSEN.sorcerer.acties.find(a => a.id === 'metamagic').keuze;
    assert.deepStrictEqual(Object.fromEntries(OB.OPTIES.map(o => [o.naam, o.kost])), prijs);
    assert.deepStrictEqual(Object.keys(G.GEBAREN).sort(), [...IDS].sort()); assert.strictEqual(new Set(IDS.map(B.teken)).size, 13);
    for (const o of OB.OPTIES) assert.ok(o.tekst.length && o.tekst.every(t => /^[A-Z].*[.]$/.test(t) && !/\*/.test(t)), o.naam);
    for (const k of Object.values(B.EIND)) assert.ok(B.KLANK[k], k);
  });
  it('ken je er 2, en op level 10 en 17 steeds 2 erbij', () => assert.deepStrictEqual([1, 2, 9, 10, 16, 17, 20].map(OB.kent), [0, 2, 2, 4, 4, 6, 6]));
  it('zegt wat er met een spreuk gebeurt', () => {
    const g = (o, s, cha) => { const r = OB.gevolg(o, spreuk(s), cha); return r.past ? [r.van, r.naar].filter(Boolean).join(' > ') : false; };
    assert.strictEqual(g('Distant Spell', 'Fireball'), '150 feet > 300 feet'); assert.strictEqual(g('Distant Spell', 'Shocking Grasp'), 'Touch > 30 feet'); assert.strictEqual(g('Distant Spell', 'Shield'), false);
    assert.strictEqual(g('Extended Spell', 'Haste'), '1 minute > 2 minutes'); assert.strictEqual(g('Extended Spell', 'Fireball'), false); assert.strictEqual(OB.gevolg('Extended Spell', { duration: '24 hours' }).past, false); assert.strictEqual(OB.gevolg('Extended Spell', { duration: '8 hours' }).naar, '16 hours');
    assert.strictEqual(g('Quickened Spell', 'Fireball'), 'Action > Bonus Action'); assert.strictEqual(g('Quickened Spell', 'Shield'), false); assert.strictEqual(OB.gevolg('Quickened Spell', { casting_time: 'Bonus Action' }).past, false);
    assert.strictEqual(g('Twinned Spell', 'Hold Person'), 'Level 2 > Level 3, dus een extra doelwit'); assert.strictEqual(g('Twinned Spell', 'Fireball'), false);
    assert.match(g('Careful Spell', 'Fireball', 4), /4 wezens slagen/); assert.match(g('Careful Spell', 'Fireball', -1), /1 wezen slaagt/); assert.strictEqual(g('Heightened Spell', 'Fire Bolt'), false);
    assert.ok(g('Seeking Spell', 'Fire Bolt')); assert.strictEqual(g('Seeking Spell', 'Fireball'), false); assert.strictEqual(g('Transmuted Spell', 'Fireball'), 'Fire'); assert.strictEqual(g('Transmuted Spell', 'Disintegrate'), false);
    // Material dat geld kost blijft nodig, ook bij Subtle Spell.
    assert.match(g('Subtle Spell', 'Fireball'), /Geen components/); assert.match(g('Subtle Spell', 'Chromatic Orb'), /Alleen het Material/);
  });
});

// Speelt een gebaar met een eigen vinger: `pad` is een lijst punten, in `sec` seconden.
const doe = (g, pad, sec = .8, los = true) => { const n = Math.ceil(sec / .016); g.neer(pad[0]); for (let i = 1; i <= n && !g.s.klaar; i++) { const u = i / n * (pad.length - 1), j = Math.min(pad.length - 2, Math.floor(u)), f = u - j; g.tik(.016); g.trek([0, 1].map(k => pad[j][k] + (pad[j + 1][k] - pad[j][k]) * f), .016); } if (los) g.los(); return g.s.klaar; };
const tik = (g, sec) => { for (let t = 0; t < sec; t += .016) g.tik(.016); };
const heel = (v) => [v.rek, v.hoek, v.tril, v.gloed, v.dof, v.maat, ...v.ankers.flat(), ...v.deuk.flat(), ...(v.los || [])].every(Number.isFinite) && v.maat > .2 && v.dof < 1;

describe('De gebaren', () => {
  it('kunnen allemaal voorgedaan worden, ook in een halve tijd, en geven steeds een hele vorm', () => {
    for (const id of IDS) for (const deel of [1, .5]) for (const n of [1, 3, 5]) for (const was of ['', 'Fire', 'Cold']) {
      const g = G.maakGebaar(id, { n, was }), ms = G.GEBAREN[id].duur * deel; g.speel(ms); let t = 0;
      while (!g.s.klaar && t < 5) { assert.ok(heel(g.tik(.016)), `${id} op ${t}`); t += .016; }
      assert.ok(t * 1000 / ms < 1.05, `${id} moet zichzelf afmaken (${(t * 1000 / ms).toFixed(2)})`);
      for (let i = 0; i < 90; i++) assert.ok(heel(g.tik(.016)), `${id} na afloop`);
    }
  });
  it('lukken niet half, en zakken terug als je loslaat', () => {
    const half = { twinned: [[.1, 0], [.45, 0]], distant: [[.1, 0], [-.2, 0]], subtle: [[0, -.6], [0, 0]], empowered: [[0, 0], [.4, 0], [-.4, 0]], seeking: [[-.74, .5], [0, 0]], smelten: [[-.72, -.6], [-.5, -.5]], maken: [[.85, 0], [.5, 0]], heightened: [[0, 0], [.05, 0]] };
    for (const [id, pad] of Object.entries(half)) { const g = G.maakGebaar(id); assert.strictEqual(doe(g, pad, .7), false, id); assert.ok(g.s.v > .1, `${id} kwam op gang`); tik(g, 1.8); assert.strictEqual(g.s.klaar, false, id); if (!['seeking', 'smelten'].includes(id)) assert.ok(g.s.v < .05, `${id} zakt terug`); }
  });
  it('beginnen op de goede plek: naast de bol trekken doet niets', () => { for (const id of ['twinned', 'distant', 'empowered']) assert.strictEqual(doe(G.maakGebaar(id), [[.9, .5], [-.9, .5], [.9, .5]]), false, id); assert.strictEqual(doe(G.maakGebaar('maken'), [[.2, 0], [0, 0]]), false); });
  it('Distant schiet pas weg bij het loslaten, de andere kant op', () => {
    const g = G.maakGebaar('distant'); assert.strictEqual(doe(g, [[0, 0], [-.7, 0]], .6, false), false); g.los(); assert.ok(g.s.klaar); let v; for (let i = 0; i < 50; i++) v = g.tik(.016); assert.ok(v.ankers[0][0] > 1);
  });
  it('Quickened wil vaart: traag tikken haalt het niet', () => {
    const klik = (sec) => { const g = G.maakGebaar('quickened'); for (let i = 0; i < 12 && !g.s.klaar; i++) { g.neer([0, 0]); g.los(); tik(g, sec); } return g.s.klaar; }; assert.ok(klik(.15)); assert.ok(!klik(.9));
  });
  it('Subtle wil rust: te snel strijken haalt het niet', () => { assert.ok(doe(G.maakGebaar('subtle'), [[0, -.7], [0, .7]], 1.4)); assert.ok(!doe(G.maakGebaar('subtle'), [[0, -.7], [0, .7]], .25)); });
  it('Transmuted neemt de soort waar je heen wijst, en nooit die hij al is', () => {
    for (const [i, soort] of G.SOORTEN.entries()) { const g = G.maakGebaar('transmuted', { was: 'Fire' }); doe(g, [[0, 0], G.plekVan(i)]); assert.strictEqual(g.s.klaar, soort !== 'Fire', soort); assert.strictEqual(G.SOORTEN[g.s.kies], soort); }
    const w = G.maakGebaar('transmuted', { was: 'Cold', wil: 'Acid' }); w.speel(); tik(w, 2); assert.strictEqual(G.SOORTEN[w.s.kies], 'Acid'); assert.deepStrictEqual([...G.SOORTEN].sort(), [...OB.WISSEL].sort());
  });
  it('Careful vraagt iedereen, en vergeet niet wie je al had', () => { const g = G.maakGebaar('careful', { n: 3 }); for (let i = 0; i < 3; i++) { assert.ok(!g.s.klaar); g.neer(G.vriend(i, 3)); g.los(); tik(g, .5); } assert.ok(g.s.klaar); });
  it('Extended telt alleen tikken op het hoogste punt', () => {
    const slag = (fase) => { const g = G.maakGebaar('extended'); for (let k = 0; k < 6 && !g.s.klaar; k++) { let v = g.s.fase || 0; for (let i = 0; i < 400; i++) { g.tik(.016); if (v < fase && g.s.fase >= fase) break; v = g.s.fase; } g.neer([0, 0]); g.los(); } return g.s.klaar; };
    assert.ok(slag(.5)); assert.ok(!slag(.05));
  });
});

describe('De druppels', () => {
  const rust = (v) => { const d = D.maakDruppels(); d.zet({ ...G.RUST, ...v }); return d.lijst; };
  it('blijven een geheel, en gaan bij Twinned echt uit elkaar', () => {
    const breedte = (l) => { const x = l.map(b => b.x).sort((a, b) => a - b); return Math.max(...x.slice(1).map((v, i) => v - x[i])); };
    assert.ok(breedte(rust({})) < .15); assert.ok(breedte(rust({ ankers: [[-.66, 0], [.66, 0]], maat: .9 })) > .55);
  });
  it('laten bij Careful een opening waar je vrienden staan', () => { const p = G.vriend(1, 3), af = (l) => Math.min(...l.map(b => Math.hypot(b.x - p[0], b.y - p[1]))); assert.ok(af(rust({ deuk: [p] })) > af(rust({})) + .15); });
  it('hebben een kleur per schadesoort en een patroon per subclass', () => {
    for (const s of ['Acid', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Poison', 'Psychic', 'Radiant', 'Thunder', 'Bludgeoning', 'Piercing', 'Slashing']) assert.strictEqual(D.KLEUR[s]?.aard.length, 4, s);
    assert.deepStrictEqual(['Draconic Sorcery', 'Wild Magic Sorcery', 'Clockwork Sorcery', 'Aberrant Sorcery', 'Iets eigens'].map(n => D.afkomst(n).patroon), [1, 2, 3, 4, 0]);
  });
  it('gebruiken in het kaartprogramma geen omgekeerde smoothstep: dat mag een videokaart zelf invullen', () => { const m = [...D.FRAG.matchAll(/smoothstep\((-?[\d.]+),(-?[\d.]+),/g)]; assert.ok(m.length >= 3); for (const [heel2, a, b] of m) assert.ok(+a < +b, heel2); });
});

describe('Het veld', () => {
  const ctx = () => new Proxy({}, { get: (_, k) => (/Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  const doek = () => ({ width: 800, height: 800, isConnected: true, getContext: (k) => (k === '2d' ? ctx() : null), getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 800 }) });
  const op = ([x, y], timeStamp) => ({ clientX: 400 + x * 400 / 1.02, clientY: 400 + y * 400 / 1.02, timeStamp });
  const veld = (id, opt) => { const gedaan = []; const v = B.maakVeld(doek(), doek(), { klaar: (i) => gedaan.push(i) }); v.van(''); v.zet(id, opt); return { v, gedaan }; };
  it('meldt een gebaar van je eigen vinger precies één keer', () => {
    const { v, gedaan } = veld('twinned'); v.neer(op([0, 0], 0)); for (let i = 1; i <= 10; i++) { v.trek(op([i * .1, 0], i * 16)); v.schets(.016); } v.los(); for (let i = 0; i < 20; i++) v.schets(.016); assert.deepStrictEqual(gedaan, ['twinned']);
  });
  it('meldt ook wat het voordoet, en begint daarna schoon', () => { for (const id of IDS) { const { v, gedaan } = veld(id, { n: 4 }); v.speel(); for (let i = 0; i < 260; i++) v.schets(.016); assert.deepStrictEqual(gedaan, [id], id); v.opnieuw(); v.schets(.016); assert.strictEqual(v.bezig, false, id); } });
  it('meldt niets als je alleen kijkt', () => { for (const id of IDS) { const { v, gedaan } = veld(id); for (let i = 0; i < 200; i++) v.schets(.016); assert.deepStrictEqual(gedaan, [], id); } });
  it('stuurt pas iets na een gelukt gebaar, en nooit bij oefenen', () => {
    const f = lees('public', 'js', 'oerbron.js').match(/async function _gelukt[\s\S]*?\n}/)[0]; assert.match(f, /geef = !_oefen && !_waarom\(\)/); assert.match(f, /if \(geef\) \{[\s\S]*api\.post/); assert.strictEqual((lees('public', 'js', 'oerbron.js').match(/api\.post\(/g) || []).length, 1);
  });
  it('geeft Metamagic en Font of Magic geen tweede knop op het blad', () => { const s = lees('public', 'js', 'klassekracht.js'); assert.strictEqual((s.match(/_actiesHtml\(k, k\.acties\.filter\(a => [^)]*!a\.oer\)\)/g) || []).length, 2); assert.doesNotMatch(lees('public', 'js', 'app.js'), /_rollWildMagic/); });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-ob-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('De Bron op de server', () => {
  let server, io, dm, inlog; const id = {};
  const van = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht.klassen[0];
  const over = async (wie) => (await van(wie)).bronnen.find(b => b.key === 'punten').over;
  const doe2 = (wie, body, als = dm) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'sorcerer', ...body }, als);
  const leer = (wie, body, als = dm) => req(server, 'PUT', `/api/characters/${id[wie]}/klassekracht/metamagic`, body, als);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); };
    await maak('jong', { klasse: 'Sorcerer', subclass: 'Draconic Sorcery', level: 3, cha: 16 }); await maak('wild', { klasse: 'Sorcerer', subclass: 'Wild Magic Sorcery', level: 20, cha: 20 }); await maak('groen', { klasse: 'Sorcerer', level: 1, cha: 16 }); await maak('bard', { klasse: 'Bard', level: 5 });
    for (const n of ['Fireball', 'Fire Bolt']) await req(server, 'POST', `/api/player-spells/${id.jong}`, spreuk(n), dm);
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    inlog = (wie) => req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id[wie], password: pw }).then(r => r.cookie);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('bestaat voor een Sorcerer vanaf level 2, en voor niemand anders', async () => {
    assert.strictEqual((await van('jong')).oerbron.max, 2); assert.strictEqual((await van('groen')).oerbron, null); assert.ok(!(await van('bard')).oerbron);
    assert.deepStrictEqual([(await leer('groen', { opties: [] })).status, (await leer('bard', { opties: [] })).status, (await leer('jong', { opties: [] }, await inlog('bard'))).status], [409, 409, 403]);
  });
  it('laat je alleen gebruiken wat je kent, en niet te veel kiezen', async () => {
    const voor = await over('jong'); assert.strictEqual((await doe2('jong', { actie: 'metamagic', keuze: 'Distant Spell' })).status, 409); assert.strictEqual(await over('jong'), voor);
    assert.strictEqual((await leer('jong', { opties: ['Distant Spell', 'Twinned Spell', 'Subtle Spell'] })).status, 400); assert.strictEqual((await leer('jong', { opties: ['Sproeten Spell'] })).status, 400);
    assert.strictEqual((await leer('jong', { opties: ['Distant Spell', 'Transmuted Spell'] }, await inlog('jong'))).status, 200);
    assert.strictEqual((await leer('jong', { meer: { metamagic: 1 } })).body.kracht.klassen[0].oerbron.max, 3);
  });
  it('schrijft precies de prijs af en vertelt wat er met de spreuk gebeurt', async () => {
    const voor = await over('jong'), r = await doe2('jong', { actie: 'metamagic', keuze: 'Distant Spell', spreuk: 'fireball' });
    assert.strictEqual(r.body.uitkomst.tekst, 'Fireball · 150 feet → 300 feet'); assert.deepStrictEqual(r.body.uitkomst.oer, { id: 'distant', spreuk: 'Fireball', schade: 'Fire', soort: '' }); assert.strictEqual(await over('jong'), voor - 1);
  });
  it('wisselt bij Transmuted alleen naar een andere soort van de zes', async () => {
    const t = (soort) => doe2('jong', { actie: 'metamagic', keuze: 'Transmuted Spell', spreuk: 'fireball', soort }), voor = await over('jong');
    assert.deepStrictEqual([(await t('Fire')).status, (await t('Radiant')).status, (await t()).status], [400, 400, 400]); assert.strictEqual(await over('jong'), voor); assert.strictEqual((await t('Cold')).body.uitkomst.tekst, 'Fireball · Fire → Cold'); assert.strictEqual(await over('jong'), voor - 1);
  });
  it('geeft je spreuken met per Metamagic het gevolg, alleen aan jezelf en de DM', async () => {
    const p = `/api/characters/${id.jong}/klassekracht/oerbron`, r = await req(server, 'GET', p, null, await inlog('jong')); assert.deepStrictEqual(r.body.spreuken.map(s => [s.naam, s.schade]), [['Fire Bolt', 'Fire'], ['Fireball', 'Fire']]);
    assert.strictEqual(r.body.spreuken[1].gevolg.careful.naar, 'Tot 3 wezens slagen vanzelf'); assert.strictEqual((await req(server, 'GET', p, null, await inlog('bard'))).status, 403);
  });
  it('smelt een slot tot punten en maakt er weer een', async () => {
    const voor = await over('jong'); assert.strictEqual((await doe2('jong', { actie: 'slot-smelten', slot: 1 })).body.uitkomst.oer.niv, 1); assert.strictEqual(await over('jong'), voor + 1);
    assert.strictEqual((await doe2('jong', { actie: 'slot-maken', slot: 1 })).status, 200); assert.strictEqual(await over('jong'), voor - 1); assert.strictEqual((await doe2('jong', { actie: 'slot-maken', slot: 1 })).status, 409);
  });
  it('rolt de Wild Magic Surge alleen bij Wild Magic', async () => {
    const r = await doe2('wild', { actie: 'surge' }); assert.ok(r.body.uitkomst.getal >= 1 && r.body.uitkomst.getal <= 100); assert.strictEqual((await doe2('jong', { actie: 'surge' })).status, 409);
    const app = lees('public', 'js', 'app.js'), blok = app.slice(app.indexOf('const WILD_MAGIC_TABLE = ['), app.indexOf("|| '';", app.indexOf('window._surgeTekst')) + 6), w = { window: {} }; vm.runInNewContext(blok, w);
    for (let i = 1; i <= 100; i++) assert.ok(w.window._surgeTekst(i).length > 10, `worp ${i}`); assert.strictEqual(w.window._surgeTekst(1), w.window._surgeTekst(2)); assert.notStrictEqual(w.window._surgeTekst(2), w.window._surgeTekst(3));
  });
  it('geeft op level 20 alleen tijdens Innate Sorcery een gratis Metamagic', async () => {
    await leer('wild', { opties: ['Heightened Spell'] }); const gratis = () => doe2('wild', { actie: 'metamagic', keuze: 'Heightened Spell', gratis: true }), voor = await over('wild');
    await gratis(); assert.strictEqual(await over('wild'), voor - 2); await doe2('wild', { actie: 'innate' }); assert.ok((await van('wild')).oerbron.gratis); await gratis(); assert.strictEqual(await over('wild'), voor - 2);
    await doe2('jong', { actie: 'innate' }); assert.ok((await van('jong')).oerbron.gloeit); assert.ok(!(await van('jong')).oerbron.gratis);
  });
});
