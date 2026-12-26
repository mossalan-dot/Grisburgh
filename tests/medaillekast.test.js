// De medaillekast: Weapon Mastery, elk wapen zijn tekening, en de oefenpop.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const MK = require('../lib/medaillekast');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = {};
vm.runInNewContext(`${kaal('sigil.js')}\n{ ${kaal('wapens.js')}\n${kaal('blauwdruk.js')}\nthis.B = { WAPENS, vormVan, blauwdrukSvg, onderdelen }; { ${kaal('medaille.js').replace(/^const n = .*$/m, '')}\nthis.M = { MASTERY, UITKOMST, medaille, popSvg, manier, lintje }; } }`, c);
const { WAPENS, vormVan, blauwdrukSvg, onderdelen } = c.B, { MASTERY, UITKOMST, medaille, popSvg, manier, lintje } = c.M;

describe('De regels van Weapon Mastery', () => {
  it('volgen de tabel van elke class', () => {
    assert.deepStrictEqual([1, 3, 4, 9, 10, 15, 16, 20].map(l => MK.aantal('fighter', l)), [3, 3, 4, 4, 5, 5, 6, 6]);
    assert.deepStrictEqual([1, 4, 10, 20].map(l => MK.aantal('barbarian', l)), [2, 3, 4, 4]);
    assert.deepStrictEqual(['paladin', 'ranger', 'rogue', 'monk', 'wizard'].map(k => MK.aantal(k, 20)), [2, 2, 2, 0, 0]);
  });
  it('kennen elk wapen met zijn property, en zeggen bij welke class het past', () => {
    const w = MK.wapens(), van = (n) => w.find(x => x.naam === n);
    assert.strictEqual(w.length, 38); assert.strictEqual(new Set(w.map(x => x.naam)).size, 38);
    assert.deepStrictEqual(['War Pick', 'Pistol', 'Greataxe', 'Longbow', 'Dagger', 'Pike', 'Maul', 'Greatsword'].map(n => van(n).mastery), ['Sap', 'Vex', 'Cleave', 'Slow', 'Nick', 'Push', 'Topple', 'Graze']);
    assert.ok(!van('Longbow').past.includes('barbarian') && van('Longbow').past.includes('fighter'));
    assert.ok(van('Rapier').past.includes('rogue') && van('Club').past.includes('rogue') && !van('Greataxe').past.includes('rogue'));
    assert.deepStrictEqual([van('Dart').afstand, van('Sling').afstand, van('Javelin').afstand], [true, true, false]);
  });
  it('hebben van alle acht de SRD-tekst, elk bij de goede naam', () => {
    const m = Object.fromEntries(MK.masteries().map(x => [x.naam, x.desc]));
    assert.deepStrictEqual(Object.keys(m).sort(), Object.keys(MASTERY).sort());
    for (const [naam, woord] of Object.entries({ Cleave: 'second creature', Graze: 'misses', Nick: 'Light property', Push: '10 feet straight away', Sap: 'Disadvantage', Slow: 'Speed by 10 feet', Topple: 'Prone', Vex: 'Advantage on your next' })) assert.ok(m[naam].includes(woord), naam);
  });
});

describe('Elk wapen zijn tekening', () => {
  it('heeft een eigen vorm voor elk wapen uit de SRD', () => {
    for (const w of MK.wapens()) assert.strictEqual(vormVan(`${w.naam} weapon`), w.naam.toLowerCase(), w.naam);
    const kaalste = new Set(WAPENS.map(w => blauwdrukSvg(w, { kaal: true }))); assert.strictEqual(kaalste.size, WAPENS.length, 'geen twee dezelfde');
  });
  it('is zonder kapotte getallen, en houdt genoeg over om te bouwen', () => {
    for (const w of WAPENS) {
      const s = blauwdrukSvg(w); assert.doesNotMatch(s, /NaN|undefined|Infinity/, w);
      const d = onderdelen(w); assert.ok(d.length >= 4, `${w}: ${d.length} delen`); assert.ok(d.some(x => x.dx || x.dy), w);
    }
  });
  it('laat een magisch voorwerp dat alleen op een wapen lijkt met rust', () => {
    assert.deepStrictEqual(['Staff of Flowers', 'Bag of Holding', 'Dagger of Venom', 'Flame Tongue'].map(n => vormVan(n)), ['staf', 'tas', 'dagger', 'longsword']);
  });
});

describe('Medaille en oefenpop', () => {
  it('geven elke mastery een eigen lint en een eigen vorm', () => {
    assert.strictEqual(new Set(Object.keys(MASTERY).map(lintje)).size, 8);
    assert.strictEqual(new Set(Object.values(MASTERY).map(m => m.vorm)).size, 8);
    for (const w of MK.wapens()) assert.doesNotMatch(medaille({ mastery: w.mastery, wapen: w.naam, soort: w.soort }), /NaN|undefined/, w.naam);
    assert.match(medaille({ mastery: 'Sap', wapen: 'Mace', soort: 'Simple' }), /mk-rand"[^>]*bd-koper/); assert.match(medaille({ mastery: 'Sap', wapen: 'War Pick', soort: 'Martial' }), /mk-rand"[^>]*bd-staal/);
  });
  it('laten een wapen bewegen zoals je het gebruikt', () => {
    const van = (n) => manier(MK.wapen(n));
    assert.deepStrictEqual(['Greataxe', 'Rapier', 'Javelin', 'Dart', 'Longbow', 'Pistol', 'Sling'].map(van), ['zwaai', 'steek', 'gooi', 'gooi', 'schiet', 'schiet', 'zwaai']);
  });
  it('hebben voor elke mastery een scène, en alles wat die scène aanraakt staat in de tekening', () => {
    const js = lees('public', 'js', 'medaille.js'), spel = js.slice(js.indexOf('export function speelPop'));
    for (const m of Object.keys(MASTERY)) {
      assert.ok(UITKOMST[m], m); const i = spel.indexOf(`    ${m}: () =>`); assert.ok(i > 0, m);
      const scene = spel.slice(i, spel.indexOf('\n', i)), svg = popSvg(MK.wapens().find(w => w.mastery === m), m);
      for (const [, k] of scene.matchAll(/\$\('\.([\w-]+)'\)/g)) assert.ok(svg.includes(k), `${m} mist ${k}`);
    }
  });
  it('gebruiken alleen klanken die bestaan', () => {
    const recepten = [...lees('public', 'js', 'kast-klank.js').matchAll(/^ {2}(\w+): \(c, u/gm)].map(m => m[1]);
    const gevraagd = [...lees('public', 'js', 'medaille.js').matchAll(/klank\((?:hoe === 'schiet' \? )?'(\w+)'(?: : '(\w+)')?/g), ...lees('public', 'js', 'medaillekast.js').matchAll(/kastKlank\('(\w+)'/g)].flatMap(m => [m[1], m[2]].filter(Boolean));
    for (const k of gevraagd) assert.ok(recepten.includes(k), k);
    for (const k of recepten) assert.ok(gevraagd.includes(k), `${k} klinkt nergens`);
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-mk-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('De kast op de server', () => {
  let server, io, dm, speler, ik, ander;
  const zet = (b, als = dm, wie = ik) => req(server, 'PUT', `/api/characters/${wie}/klassekracht/mastery`, b, als);
  const stand = async (wie = ik) => (await req(server, 'GET', `/api/characters/${wie}/klassekracht`, null, dm)).body.kracht?.medailles;
  const ben = (b, wie = ik) => req(server, 'PATCH', `/api/player-profile/${wie}`, b, dm);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (name) => (await req(server, 'POST', '/api/entities/personages', { name, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    ik = await maak('Wanda Kling'); ander = await maak('Rik Vos');
    await ben({ klasse: 'Fighter', level: 3, str: 18, dex: 12 }); await ben({ klasse: 'Wizard', level: 5 }, ander);
    const pw = (await req(server, 'GET', '/api/groups', null, dm)).body.groups.find(g => g.id === 'groep1').password;
    speler = (id) => req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id, password: pw }).then(r => r.cookie);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('bestaat alleen voor wie Weapon Mastery heeft, en alleen jij mag eraan zitten', async () => {
    assert.ok(!(await stand(ander))); assert.strictEqual((await zet({ wapens: ['Dagger'] }, dm, ander)).status, 409);
    const q = await stand(); assert.deepStrictEqual([q.max, q.regel, q.wapens.length, q.tactical.length], [3, 3, 0, 0]);
    assert.strictEqual((await zet({ wapens: ['Dagger'] }, await speler(ander))).status, 403);
    assert.strictEqual((await zet({ wapens: ['Dagger'] }, await speler(ik))).status, 200);
  });
  it('weigert wat geen wapen is en wat er te veel is; het maximum kun je verzetten', async () => {
    assert.strictEqual((await zet({ wapens: ['Lepel'] })).status, 400);
    assert.strictEqual((await zet({ wapens: ['Maul', 'Glaive', 'Dagger', 'Longbow'] })).status, 400);
    assert.strictEqual((await zet({ wapens: ['Maul', 'Glaive', 'Dagger', 'Longbow'], meer: { mastery: 1 } })).status, 200);
    const q = await stand(); assert.deepStrictEqual([q.max, q.regel, q.meer], [4, 3, 1]);
    // Zakt het maximum, dan blijft wat je al had.
    assert.strictEqual((await zet({ meer: { mastery: 0 } })).status, 200); assert.strictEqual((await stand()).wapens.length, 4);
  });
  it('rekent de Save DC met het goede getal', async () => {
    const w = (n, q) => q.wapens.find(x => x.naam === n), q = await stand();
    assert.deepStrictEqual([w('Maul', q).dc, w('Maul', q).mod, w('Longbow', q).mod, w('Dagger', q).mod], [14, 4, 1, 4], '8 + 4 + 2, en een boog gaat op Dexterity');
  });
  it('telt je classes op, en geeft Tactical Master op level 9', async () => {
    await ben({ klasse: 'Fighter', level: 9, multiclass: true, multiKlasse: 'Rogue', multiKlasseLevel: 1 });
    const q = await stand(); assert.deepStrictEqual([q.regel, [...q.tactical]], [6, ['Push', 'Sap', 'Slow']]);
  });
});
