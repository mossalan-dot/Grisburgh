// Het liedboek: ieder zijn lied, en Bardic Inspiration als je het uitspeelt.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const LB = require('../lib/liedboek');
const c = {};
vm.runInNewContext(`${lees('public', 'js', 'instrument.js').replace(/^import .*$/gm, '').replace(/^export /gm, '')}\nthis.I = { BAAN, INSTRUMENT, TEKEN, instrumentSvg, noot, balk };`, c);
const { BAAN, INSTRUMENT, TEKEN, instrumentSvg, noot, balk } = c.I;
const NAMEN = ['Wanda Kling', 'Rik Vos', 'Tibbe Klepel', 'Brokk', 'Eikel Mos', 'Lyra Snaarzang', 'Åse', '李', "D'Arcy"];

describe('Een lied', () => {
  it('blijft voor dezelfde naam altijd hetzelfde, en is voor ieder anders', () => {
    for (const n of NAMEN) assert.deepStrictEqual(LB.lied(n, 'Bard'), LB.lied(n, 'Bard'));
    assert.strictEqual(new Set(NAMEN.map(n => JSON.stringify(LB.maak(n, 'vrolijk')))).size, NAMEN.length);
    // Vastgelegd, want een party herkent het: verandert de maker, dan verandert ieders lied.
    assert.deepStrictEqual(LB.lied('Wanda Kling', 'Fighter').noten, [[6,1],[4,1],[2,2],[4,1],[2,1],[0,2],[1,2],[0,3]]);
  });
  it('past op acht snaren, komt thuis op de laagste of de hoogste, en is zo gespeeld', () => {
    for (const n of NAMEN) for (const s of Object.keys(LB.SFEREN)) for (let nr = 0; nr < 12; nr++) {
      const l = LB.lied(n, '', { sfeer: s, nr }), wat = `${n} ${s} ${nr}`;
      assert.ok(LB.schoon(l.noten), wat); assert.ok([0, 7].includes(l.noten.at(-1)[0]), wat); assert.strictEqual(l.noten.at(-1)[1], 3, wat);
      assert.ok(new Set(l.noten.map(x => x[0])).size >= 3, `${wat} is een deuntje`);
      assert.ok(l.noten.reduce((t, x) => t + x[1], 0) * l.ms < 4000, `${wat} duurt te lang`);
    }
  });
  it('volgt je class, tenzij de Bard iets anders kiest', () => {
    assert.strictEqual(LB.lied('Wanda Kling', 'Fighter').titel, 'De mars van Wanda');
    assert.strictEqual(LB.lied('Rik Vos', 'rogue').titel, 'De klaagzang van Rik');
    assert.strictEqual(LB.lied('Wanda Kling', 'Fighter', { sfeer: 'dromerig' }).titel, 'De ballade van Wanda');
    assert.notDeepStrictEqual(LB.lied('Wanda Kling', 'Fighter', { nr: 1 }).noten, LB.lied('Wanda Kling', 'Fighter').noten);
  });
  it('heeft per sfeer een toonladder die omhoog loopt, met een eigen tempo en titel', () => {
    for (const [id, s] of Object.entries(LB.SFEREN)) { assert.strictEqual(s.ladder.length, LB.SNAREN, id); s.ladder.forEach((t, i) => assert.ok(!i || t > s.ladder[i - 1], id)); for (const r of s.ritmes) assert.strictEqual(r.length, 8, id); }
    assert.strictEqual(new Set(Object.values(LB.SFEREN).map(s => s.titel('X'))).size, 4);
  });
});

describe('Het instrument', () => {
  it('kent de server en de tekening allebei', () => { assert.deepStrictEqual(Object.keys(INSTRUMENT), LB.INSTRUMENTEN); assert.deepStrictEqual(Object.keys(TEKEN), LB.INSTRUMENTEN); });
  it('heeft acht banen met een lichtje, elk op zijn plek', () => {
    for (const s of LB.INSTRUMENTEN) {
      const svg = instrumentSvg(s); assert.doesNotMatch(svg, /NaN|undefined/, s);
      for (let i = 0; i < 8; i++) assert.match(svg, new RegExp(`class="in-baan" data-i="${i}"[\\s\\S]*?in-licht" cx="${BAAN(i)}"`), `${s} ${i}`);
      assert.strictEqual((svg.match(/in-ding|in-snaar/g) || []).length >= 8, true, `${s} beweegt`);
    }
  });
  it('klinkt een octaaf hoger op de achtste snaar', () => {
    for (const s of LB.INSTRUMENTEN) { const l = LB.SFEREN.heldhaftig.ladder; assert.ok(Math.abs(noot(s, l, 7).f / noot(s, l, 0).f - 2) < 1e-9, s); }
  });
  it('schrijft elke noot op, hoger op de balk naarmate hij hoger klinkt', () => {
    const svg = balk([[0, 1], [4, 2], [7, 3]]), y = [...svg.matchAll(/<ellipse class="lb-kop[^"]*" cx="[\d.]+" cy="([\d.]+)"/g)].map(m => +m[1]);
    assert.strictEqual(y.length, 3); assert.ok(y[0] > y[1] && y[1] > y[2]);
    assert.strictEqual((svg.match(/lb-kop--open/g) || []).length, 2); assert.strictEqual((svg.match(/lb-punt/g) || []).length, 1);
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-lb-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('Het liedboek op de server', () => {
  let server, io, dm, inlog; const id = {};
  const kracht = async (wie = id.bard) => (await req(server, 'GET', `/api/characters/${wie}/klassekracht`, null, dm)).body.kracht;
  const boek = async () => (await kracht()).klassen.find(k => k.id === 'bard');
  const zet = (b, als = dm, wie = id.bard) => req(server, 'PUT', `/api/characters/${wie}/klassekracht/liedboek`, b, als);
  const doe = (actie, b) => req(server, 'POST', `/api/characters/${id.bard}/klassekracht`, { klasse: 'bard', actie, ...b }, dm);
  const van = (b, wie) => b.liedboek.liederen.find(l => l.id === wie);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, name, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); };
    await maak('bard', 'Lyra Snaarzang', { klasse: 'Bard', level: 5, cha: 14 }); await maak('fighter', 'Wanda Kling', { klasse: 'Fighter', level: 5 }); await maak('rogue', 'Rik Vos', { klasse: 'Rogue', level: 5 });
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    inlog = (wie) => req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: wie, password: pw }).then(r => r.cookie);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('heeft een lied voor iedereen behalve jezelf, en is alleen van de Bard', async () => {
    const b = await boek(); assert.deepStrictEqual(b.liedboek.liederen.map(l => l.id).sort(), [id.fighter, id.rogue].sort());
    assert.deepStrictEqual([b.liedboek.die, van(b, id.fighter).titel, van(b, id.fighter).heeft], ['d8', 'De mars van Wanda', null]);
    assert.strictEqual((await zet({ instrument: 'lyre' }, await inlog(id.rogue))).status, 403); assert.strictEqual((await zet({ instrument: 'lyre' }, dm, id.fighter)).status, 409);
    assert.strictEqual((await zet({ instrument: 'lyre' }, await inlog(id.bard))).status, 200); assert.strictEqual((await boek()).liedboek.instrument, 'lyre');
  });
  it('weigert wat geen lied is', async () => {
    const l = (lied) => zet({ lied: { doel: id.rogue, ...lied } }).then(r => r.status);
    assert.deepStrictEqual([await l({ noten: [[0, 1]] }), await l({ noten: [[0, 1], [9, 1], [2, 1]] }), await l({ noten: Array(17).fill([1, 1]) }), await l({ sfeer: 'toString' }), await l({ doel: id.bard }), (await zet({ instrument: 'drum' })).status], [400, 400, 400, 400, 400, 400]);
  });
  it('houdt je eigen noten bij een andere sfeer, en vervangt ze bij een ander lied', async () => {
    const noten = [[0, 1], [2, 2], [4, 3]]; await zet({ lied: { doel: id.rogue, noten } });
    await zet({ lied: { doel: id.rogue, sfeer: 'vrolijk' } }); let l = van(await boek(), id.rogue); assert.deepStrictEqual([l.noten, l.zelf, l.sfeer], [noten, true, 'vrolijk']);
    await zet({ lied: { doel: id.rogue, nr: 1 } }); l = van(await boek(), id.rogue); assert.deepStrictEqual([l.zelf, l.noten.length, l.sfeer], [false, 8, 'vrolijk']);
  });
  it('geeft de die, en vraagt voor een use erbij een spell slot', async () => {
    assert.strictEqual((await doe('font', { slot: 1 })).status, 409, 'nog vol');
    assert.strictEqual((await doe('inspireer', { doel: id.fighter })).status, 200);
    let b = await boek(); assert.deepStrictEqual([van(b, id.fighter).heeft, b.bronnen[0].over], ['d8', 1]);
    const vrij = async () => { const s = (await kracht()).slots[1]; return s ? s.max - s.used : 0; }, voor = await vrij(); assert.ok(voor > 0);
    assert.strictEqual((await doe('font', { slot: 1 })).status, 200); assert.deepStrictEqual([(await boek()).bronnen[0].over, await vrij()], [2, voor - 1]);
    assert.strictEqual((await doe('font', { slot: 1 })).status, 409, 'weer vol, dus geen slot kwijt'); assert.strictEqual(await vrij(), voor - 1);
  });
  it('laat het lied nog eens klinken als de die gebruikt wordt', async () => {
    const ds = () => JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
    assert.strictEqual(ds().inspiratieDie[id.fighter].lied.titel, 'De mars van Wanda'); assert.strictEqual(ds().inspiratieDie[id.fighter].lied.instrument, 'lyre');
    const r = lees('routes', 'api.js'), i = r.indexOf("inspiratie/gebruik'"); assert.match(r.slice(i, r.indexOf('\n});', i)), /lied: ins\.lied/);
  });
});

describe('Het liedboek op het scherm', () => {
  const js = lees('public', 'js', 'liedboek.js'), blok = (van, tot) => js.slice(js.indexOf(van), js.indexOf(tot, js.indexOf(van)));
  it('vraagt de server pas iets als het lied uit is', () => {
    assert.doesNotMatch(blok('function _raak(', '\n}'), /api\./); assert.match(blok('function _raak(', '\n}'), /if \(_n >= l\.noten\.length\) _uit\(\)/);
    assert.match(blok('async function _uit(', '\n}'), /if \(geef\) \{[\s\S]*actie: 'inspireer'/); assert.strictEqual((js.match(/actie: 'inspireer'/g) || []).length, 1);
  });
  it('geeft niets aan wie al een die heeft, of als je uses op zijn', () => { assert.match(js, /const mag = \(\) => \{ const l = lied\(\); return l && !l\.heeft && uses\(\)\.over > 0; \}/); });
  it('heeft één ingang op het blad: inspireren krijgt geen tweede knop', () => { assert.match(lees('public', 'js', 'klassekracht.js'), /!a\.sub && !a\.vormen && !a\.lied/); });
});
