// De medaillekast: Weapon Mastery, elk wapen zijn tekening, en de schets.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const MK = require('../lib/medaillekast');
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = {};
vm.runInNewContext(`${kaal('sigil.js')}\n{ const { FILMS, MAAKSELS, maakselBouw, MOD_IDS, VOCHT } = (() => { ${kaal('maaksels.js')}\nreturn { FILMS, MAAKSELS, maakselBouw, MOD_IDS, VOCHT }; })();\n${kaal('geschut.js')}\n${kaal('wapens.js')}\n${kaal('blauwdruk.js')}\nthis.B = { WAPENS, vormVan, blauwdrukSvg, onderdelen }; { ${kaal('medaille.js').replace(/^const n = .*$/m, '')}\nthis.M = { MASTERY, MODEL, VORM, medaille, lintje }; }\n${kaal('schetsteksten.js')}\n${kaal('schetsleven.js')}\n{ const { kleed, kleur, decorVan } = (() => { ${kaal('waterverf.js')}\nreturn { kleed, kleur, decorVan }; })();\n${kaal('schets.js').replace(/^const n = /m, 'const n2 = ').replace('const n2 = (x) => Math.round(x * 10) / 10, GROND', 'const GROND')}\nthis.G = { baan, draai, figuur, GROND, HOUDING, knip, meng, rond }; this.Z = { UITKOMST, HOUDING, manier, scene, beeld, wiebel, tot, schetsSvg }; } }`, c);
const { WAPENS, vormVan, blauwdrukSvg, onderdelen } = c.B, { MASTERY, MODEL, medaille, lintje } = c.M, { UITKOMST, manier, scene, beeld, wiebel, tot, schetsSvg } = c.Z;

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

describe('Medaille en schets', () => {
  it('geven elke mastery een eigen lint en elk wapen een eigen model', () => {
    assert.strictEqual(new Set(Object.keys(MASTERY).map(lintje)).size, 8);
    const namen = MK.wapens().map(w => w.naam); assert.deepStrictEqual(Object.keys(MODEL).sort(), [...namen].sort());
    assert.strictEqual(new Set(Object.values(MODEL)).size, namen.length, 'geen twee dezelfde');
    for (const w of MK.wapens()) assert.doesNotMatch(medaille({ mastery: w.mastery, wapen: w.naam, soort: w.soort }), /NaN|undefined/, w.naam);
    assert.match(medaille({ mastery: 'Sap', wapen: 'Mace', soort: 'Simple' }), /mk-rand"[^>]*bd-koper/); assert.match(medaille({ mastery: 'Sap', wapen: 'War Pick', soort: 'Martial' }), /mk-rand"[^>]*bd-staal/);
  });
  it('geven tien orden achter elkaar tien verschillende modellen', () => {
    for (const van of [0, 5, 11]) assert.strictEqual(new Set(Array.from({ length: 10 }, (_, i) => medaille({ orde: 'x', nr: van + i }))).size, 10);
    assert.doesNotMatch(medaille({ orde: 'x', nr: 99 }), /NaN|undefined/);
  });
  it('laten een wapen bewegen zoals je het gebruikt', () => {
    const van = (n) => manier(MK.wapen(n));
    assert.deepStrictEqual(['Greataxe', 'Rapier', 'Javelin', 'Dart', 'Longbow', 'Pistol', 'Sling'].map(van), ['zwaai', 'steek', 'gooi', 'gooi', 'schiet', 'schiet', 'zwaai']);
  });
  // Waar het hoofd van de ander is: de eerste inktstreek is zijn hoofd.
  const hoofd = (b) => { const p = b.streken.filter(x => x.soort === 'inkt')[0].p; return [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; };
  const eind = (naam, m) => { const s = scene(MK.wapen(naam), m); return [beeld(s, 0.1), beeld(s, s.eind), s]; };
  it('eindigen elke scène met wat de mastery doet', () => {
    const schuif = (m) => { const [a, b] = eind('Maul', m); return [Math.round(hoofd(b)[0] - hoofd(a)[0]), Math.round(hoofd(b)[1] - hoofd(a)[1])]; };
    assert.ok(schuif('Push')[0] > 55, 'weggeduwd'); assert.ok(schuif('Topple')[1] > 50, 'ligt op de grond'); assert.ok(schuif('Slow')[0] < -20 && schuif('Slow')[0] > -45, 'sleept zich een klein stukje vooruit');
    assert.deepStrictEqual([schuif('Vex'), schuif('Nick'), schuif('Graze')], [[0, 0], [0, 0], [0, 0]]);
    for (const m of Object.keys(MASTERY)) { const [a, b] = eind('Maul', m); assert.strictEqual(a.teksten.length, 0, m); assert.ok(b.teksten.some(t => t.tekst === UITKOMST[m]), m); assert.ok(b.teksten.length <= 4, `${m}: het vel heeft vier tekstregels`); assert.ok(b.streken.some(x => x.soort === 'rood' || /Slow|Nick/.test(m)), m); }
  });
  it('zijn op geen enkel moment kapot, met geen enkel wapen', () => {
    for (const w of MK.wapens()) for (const m of [w.mastery, 'Push', 'Sap']) { const s = scene(w, m); for (let t = 0; t <= s.eind; t += .11) for (const x of beeld({ ...s, naam: w.naam }, t).streken) for (const [px, py] of x.p) assert.ok(Number.isFinite(px) && Number.isFinite(py) && px > -20 && px < 345 && py > -10 && py < 160, `${w.naam} ${m} ${t.toFixed(2)} ${x.soort} ${px} ${py}`); }
  });
  it('tekenen een streek van begin naar eind, met een vaste ruis per tel', () => {
    const p = [[0, 0], [10, 0], [10, 10]]; assert.deepStrictEqual([...tot(p, .5)].map(q => [...q]), [[0, 0], [10, 0]]); assert.deepStrictEqual([...tot(p, .75)].map(q => [...q]), [[0, 0], [10, 0], [10, 5]]);
    assert.deepStrictEqual(wiebel(p, 3), wiebel(p, 3)); assert.notDeepStrictEqual(wiebel(p, 3), wiebel(p, 4));
    const svg = schetsSvg(MK.wapen('Maul')); for (const k of ['dun', 'inkt', 'wapen', 'rood', 'tekst', 'potlood']) assert.ok(svg.includes(`sc-${k}`), k);
  });
  it('kleden beide poppetjes aan, jou in de kleur van je subclass', () => {
    for (const m of Object.keys(MASTERY)) {
      const s = { ...scene(MK.wapen('Maul'), m), pak: 'goud' }, tel = (t, k) => beeld(s, t).verf.filter(x => x.kleur === k).length;
      assert.ok(tel(s.eind, 'goud') >= 3, m); assert.strictEqual(tel(s.eind, 'karmijn'), tel(s.eind, 'goud') * (m === 'Cleave' ? 2 : 1), m);
      for (let t = 0; t <= s.eind; t += .2) assert.ok(beeld(s, t).verf.every(x => x.p.flat().every(Number.isFinite)), m);
    }
  });
  it('zetten je de hoed van je class op, en die blijft op je hoofd', () => {
    const H = {}; vm.runInNewContext(`const { baan, draai, figuur, GROND, HOUDING, knip, meng, rond, kleed } = Z;\n${kaal('schetspapier.js')}\nthis.HOED = HOED;`, Object.assign(H, { Z: { ...c.G, kleed: () => [] } }));
    const midden = (p) => { const as = (i) => { const v = p.map(q => q[i]); return (Math.min(...v) + Math.max(...v)) / 2; }; return [as(0), as(1)]; };
    for (const klas of ['Fighter', 'Barbarian', 'Paladin', 'Ranger', 'Rogue']) for (const w of MK.wapens()) {
      const s = { ...scene(w, w.mastery), naam: w.naam, pak: 'goud' }, op = { ...s, hoed: H.HOED[klas] };
      for (let t = 0; t <= s.eind; t += .13) {
        const zonder = beeld(s, t), met = beeld(op, t), meer = met.streken.slice(), wat = `${klas} ${w.naam} ${t.toFixed(2)}`;
        for (const x of zonder.streken) { const i = meer.findIndex(y => JSON.stringify(y) === JSON.stringify(x)); assert.ok(i >= 0, wat); meer.splice(i, 1); }
        if (t < 1.24) { assert.ok(meer.every(x => x.van > t), `${wat}: eerst het poppetje, dan de hoed`); continue; }
        if (t < 1.4) continue;
        // Zijn eigen hoofd is de eerste streek van zijn figuur, en die begint op één seconde.
        const hoofd = midden(zonder.streken.filter(x => x.soort === 'inkt' && x.van >= 1 && x.van < 1.01)[0].p);
        assert.ok(meer.length >= 1, wat); for (const x of meer) { const [a, b] = midden(x.p); assert.ok(Math.hypot(a - hoofd[0], b - hoofd[1]) < 26, wat); assert.ok(x.p.every(q => q[1] > 0), wat); }
        assert.ok(met.verf.length > zonder.verf.length, wat);
      }
    }
    const vlug = { ...scene(MK.wapen('Maul'), 'Topple', true), pak: 'goud' }; const er = (z) => beeld(z, 0).streken.filter(x => x.van <= 0).length; assert.ok(er({ ...vlug, hoed: H.HOED.Fighter }) > er(vlug), 'bij een herhaling staat hij er meteen');
    const kast = lees('public', 'js', 'medaillekast.js'), decor = kast.slice(kast.indexOf('const _decor'), kast.indexOf('\n', kast.indexOf('const _decor'))); assert.match(decor, /hoed: HOED\[d\.klas\]/);
    const speel = lees('public', 'js', 'schets.js').split('export function speelSchets')[1]; assert.match(speel, /hoed: decor\?\.hoed/);
  });
  it('gebruiken alleen klanken die bestaan', () => {
    const recepten = [...lees('public', 'js', 'kast-klank.js').matchAll(/^ {2}(\w+): \(c, u/gm)].map(m => m[1]), sch = lees('public', 'js', 'schets.js'), feat = ['schetsen-vecht.js', 'schetsen-magie.js', 'schetspapier.js'].map(f => lees('public', 'js', f)).join('\n');
    const gevraagd = [...[...sch.matchAll(/op\([^;]*?\);/g)].flatMap(m => [...m[0].matchAll(/'(\w+)'/g)].map(x => x[1])), ...[...lees('public', 'js', 'medaillekast.js').matchAll(/kastKlank\('(\w+)'/g)].map(m => m[1])].filter(k => !/^(schiet|Nick|Graze)$/.test(k));
    for (const k of gevraagd) assert.ok(recepten.includes(k), k);
    for (const k of recepten) assert.ok(gevraagd.includes(k) || new RegExp(`, '${k}'\\]`).test(feat), `${k} klinkt nergens`);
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
