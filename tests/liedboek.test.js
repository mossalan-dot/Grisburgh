// Het liedboek: ieder zijn lied, en Bardic Inspiration als je het uitspeelt.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const LB = require('../lib/liedboek');
const c = {};
vm.runInNewContext(`${lees('public', 'js', 'instrument.js').replace(/^import .*$/gm, '').replace(/^export /gm, '')}\nthis.I = { BAAN, INSTRUMENT, TEKEN, instrumentSvg, noot, balk, PLEK, raakpunt, graad };`, c);
const { BAAN, INSTRUMENT, TEKEN, instrumentSvg, noot, balk, PLEK, raakpunt, graad } = c.I;
const NAMEN = ['Wanda Kling', 'Rik Vos', 'Tibbe Klepel', 'Brokk', 'Eikel Mos', 'Lyra Snaarzang', 'Åse', '李', "D'Arcy"];

describe('Een lied', () => {
  const KL = Object.keys(LB.KLASSELIED), graden = (l) => l.noten.map(n => [LB.graad(n), n[1]]);
  it('is er voor elke class die de app meelevert', () => {
    assert.deepStrictEqual(KL, Object.keys(JSON.parse(lees('bronnen', 'class-progression.json')).classes).sort());
    assert.strictEqual(LB.lied('Rik Vos', ' rogue ').klasse, 'Rogue');
    for (const wat of [(k) => LB.lied('X', k).titel, (k) => JSON.stringify(graden(LB.lied('X', k)))]) assert.strictEqual(new Set(KL.map(wat)).size, KL.length);
  });
  it('blijft altijd hetzelfde: zelfde class, zelfde melodie, maar een eigen vingerzetting', () => {
    for (const n of NAMEN) assert.deepStrictEqual(LB.lied(n, 'Bard'), LB.lied(n, 'Bard'));
    // Vastgelegd, want een party herkent het.
    assert.deepStrictEqual(graden(LB.lied('Wanda Kling', 'Fighter')), [[0,1],[0,1],[2,1],[4,2],[2,1],[4,1],[7,2],[4,1],[9,1],[7,3]]);
    for (const n of NAMEN) assert.deepStrictEqual(graden(LB.lied(n, 'Fighter')), graden(LB.lied('Wanda Kling', 'Fighter')));
    assert.ok(new Set(NAMEN.map(n => JSON.stringify(LB.lied(n, 'Fighter').noten))).size > 4);
  });
  it('past op het instrument, gebruikt alle drie de plekken, komt thuis en is zo gespeeld', () => {
    for (const n of NAMEN) for (const k of KL) {
      const l = LB.lied(n, k), wat = `${n} ${k}`; assert.deepStrictEqual(LB.schoon(l.noten), l.noten, wat);
      assert.strictEqual(l.ladder[LB.graad(l.noten.at(-1))] % 12, 0, `${wat} eindigt op de grondtoon`); assert.strictEqual(l.noten.at(-1)[1], 3, wat);
      assert.ok(new Set(l.noten.map(x => x[2])).size >= 2, `${wat} blijft op één hoogte`);
      assert.ok(l.noten.reduce((t, x) => t + x[1], 0) * l.ms < 4000, `${wat} duurt te lang`);
    }
    // En over een hele party gezien komt elke plek aan bod.
    assert.deepStrictEqual([...new Set(KL.flatMap(k => LB.lied('Wanda Kling', k).noten.map(x => x[2])))].sort(), [0, 1, 2]);
  });
  it('blijft dezelfde melodie in een andere sfeer, en wordt een andere bij een ander nummer', () => {
    const l = LB.lied('Wanda Kling', 'Fighter'), d = LB.lied('Wanda Kling', 'Fighter', { sfeer: 'duister' });
    assert.deepStrictEqual([l.titel, d.titel], ['De wapenmars van Wanda', 'De klaagzang van Wanda']); assert.deepStrictEqual(d.noten, l.noten); assert.notDeepStrictEqual(d.ladder, l.ladder);
    for (let nr = 1; nr < 12; nr++) { const a = LB.lied('Wanda Kling', 'Fighter', { nr }); assert.ok(LB.schoon(a.noten)); assert.notDeepStrictEqual(graden(a), graden(l)); assert.deepStrictEqual(a.ladder, l.ladder); }
  });
  it('maakt er zelf een voor een class die we niet kennen', () => {
    for (const n of NAMEN) { const l = LB.lied(n, 'Klokkenluider'); assert.deepStrictEqual([l.klasse, l.sfeer], ['', 'vrolijk']); assert.ok(LB.schoon(l.noten)); }
    assert.strictEqual(new Set(NAMEN.map(n => JSON.stringify(graden(LB.lied(n, ''))))).size, NAMEN.length);
  });
  it('heeft een toonladder die over alle treden omhoog loopt', () => {
    for (const [id, s] of [...Object.entries(LB.SFEREN), ...Object.entries(LB.KLASSELIED)]) { assert.strictEqual(s.ladder.length, LB.GRADEN, id); s.ladder.forEach((t, i) => assert.ok(!i || t > s.ladder[i - 1], id)); }
  });
});

describe('Het instrument', () => {
  it('kent de server en de tekening allebei', () => { assert.deepStrictEqual(Object.keys(INSTRUMENT), LB.INSTRUMENTEN); assert.deepStrictEqual(Object.keys(TEKEN), LB.INSTRUMENTEN); });
  it('heeft acht banen met drie plekken, en een tik raakt de plek waar het lichtje ligt', () => {
    for (const s of LB.INSTRUMENTEN) {
      const svg = instrumentSvg(s); assert.doesNotMatch(svg, /NaN|undefined/, s);
      for (let i = 0; i < 8; i++) {
        const y = PLEK[s](i); assert.ok(y[0] >= 14 && y[2] <= 242 && y[1] - y[0] >= 26 && y[2] - y[1] >= 26, `${s} ${i}: ${y}`);
        assert.ok(svg.includes(`class="in-baan" data-i="${i}"`), `${s} ${i}`);
        for (let p = 0; p < 3; p++) { const m = svg.match(new RegExp(`class="in-plek" data-i="${i}" data-p="${p}">.*?in-licht" cx="([\\d.]+)" cy="([\\d.]+)"`)); assert.deepStrictEqual({ ...raakpunt(s, +m[1], +m[2]) }, { i, p }, s); }
      }
      assert.strictEqual(raakpunt(s, 0, 100), null);
      assert.strictEqual((svg.match(/in-ding|in-snaar/g) || []).length >= 8, true, `${s} beweegt`);
    }
  });
  it('rekent een plek om naar dezelfde trede als de server', () => { for (let i = 0; i < 8; i++) for (let p = 0; p < 3; p++) assert.strictEqual(graad([i, 1, p]), LB.graad([i, 1, p])); assert.strictEqual(graad([3, 1]), 3); });
  it('klinkt een octaaf hoger op de achtste snaar', () => {
    for (const s of LB.INSTRUMENTEN) { const l = LB.SFEREN.heldhaftig.ladder; assert.ok(Math.abs(noot(s, l, 7).f / noot(s, l, 0).f - 2) < 1e-9, s); }
  });
  it('schrijft elke noot op, hoger op de balk naarmate hij hoger klinkt', () => {
    const svg = balk([[0, 1], [0, 2, 1], [7, 3, 2]]), y = [...svg.matchAll(/<ellipse class="lb-kop[^"]*" cx="[\d.]+" cy="([\d.]+)"/g)].map(m => +m[1]);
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
    assert.deepStrictEqual([b.liedboek.die, van(b, id.fighter).titel, van(b, id.fighter).heeft], ['d8', 'De wapenmars van Wanda', null]);
    assert.strictEqual((await zet({ instrument: 'lyre' }, await inlog(id.rogue))).status, 403); assert.strictEqual((await zet({ instrument: 'lyre' }, dm, id.fighter)).status, 409);
    assert.strictEqual((await zet({ instrument: 'lyre' }, await inlog(id.bard))).status, 200); assert.strictEqual((await boek()).liedboek.instrument, 'lyre');
  });
  it('weigert wat geen lied is', async () => {
    const l = (lied) => zet({ lied: { doel: id.rogue, ...lied } }).then(r => r.status);
    assert.deepStrictEqual([await l({ noten: [[0, 1]] }), await l({ noten: [[0, 1], [9, 1], [2, 1]] }), await l({ noten: [[0, 1], [1, 1, 3], [2, 1]] }), await l({ noten: Array(17).fill([1, 1]) }), await l({ sfeer: 'toString' }), await l({ doel: id.bard }), (await zet({ instrument: 'drum' })).status], [400, 400, 400, 400, 400, 400, 400]);
  });
  it('houdt je eigen noten bij een andere sfeer, en vervangt ze bij een ander lied', async () => {
    const noten = [[0, 1, 0], [2, 2, 2], [4, 3, 1]]; await zet({ lied: { doel: id.rogue, noten } });
    await zet({ lied: { doel: id.rogue, sfeer: 'vrolijk' } }); let l = van(await boek(), id.rogue); assert.deepStrictEqual([l.noten, l.zelf, l.sfeer], [noten, true, 'vrolijk']);
    await zet({ lied: { doel: id.rogue, nr: 1 } }); l = van(await boek(), id.rogue); assert.deepStrictEqual([l.zelf, l.noten.length, l.sfeer], [false, 8, 'vrolijk']);
    await zet({ lied: { doel: id.rogue, sfeer: '' } }); l = van(await boek(), id.rogue); assert.deepStrictEqual([l.sfeer, l.nr], ['', 1]);
    await zet({ lied: { doel: id.rogue, terug: true } }); l = van(await boek(), id.rogue); assert.deepStrictEqual([l.nr, l.titel], [0, 'De sluipgang van Rik']);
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
    assert.strictEqual(ds().inspiratieDie[id.fighter].lied.titel, 'De wapenmars van Wanda'); assert.strictEqual(ds().inspiratieDie[id.fighter].lied.instrument, 'lyre');
    const r = lees('routes', 'api.js'), i = r.indexOf("inspiratie/gebruik'"); assert.match(r.slice(i, r.indexOf('\n});', i)), /lied: ins\.lied/);
  });
});

describe('Het liedboek op het scherm', () => {
  const js = lees('public', 'js', 'liedboek.js'), blok = (van, tot) => js.slice(js.indexOf(van), js.indexOf(tot, js.indexOf(van)));
  it('vraagt de server pas iets als het lied uit is', () => {
    assert.doesNotMatch(blok('function _raak(', '\n}'), /api\./); assert.match(blok('function _raak(', '\n}'), /if \(_n >= l\.noten\.length\) _uit\(\)/);
    assert.match(blok('async function _uit(', '\n}'), /if \(geef\) \{[\s\S]*actie: 'inspireer'/); assert.strictEqual((js.match(/actie: 'inspireer'/g) || []).length, 1);
  });
  it('speelt het lied na de laatste tik nog een keer achter elkaar, maar niet na de autoplay', () => {
    const uit = blok('async function _uit(', '\n}'), toe = blok('async function _toegift(', '\n}');
    assert.match(uit, /^async function _uit\(\) \{\n {2}const zelf = !_auto;/); assert.match(uit, /if \(zelf\) await _toegift\(b, l\);\n[^\n]*akkoord/);
    // Elke noot in de maat, en een tik breekt hem af.
    assert.match(toe, /for \(const n of l\.noten\)/); assert.match(toe, /await wacht\(n\[1\] \* l\.ms\)/); assert.match(toe, /_nogEens !== mijn/); assert.doesNotMatch(toe, /_raak\(|api\./);
  });
  it('gaat pas verder als snaar én plek kloppen', () => { assert.match(blok('function _raak(', '\n}'), /i !== nu\[0\] \|\| p !== nu\[2\]\) return;/); });
  it('geeft niets aan wie al een die heeft, of als je uses op zijn', () => { assert.match(js, /const mag = \(\) => \{ const l = lied\(\); return l && !l\.heeft && uses\(\)\.over > 0; \}/); });
  it('heeft één ingang op het blad: inspireren krijgt geen tweede knop', () => { assert.match(lees('public', 'js', 'klassekracht.js'), /!a\.sub && !a\.vormen && !a\.lied/); });
});
