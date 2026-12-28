// De jacht van de Ranger: een doelwit dat altijd te vinden is maar van wild gezwaai
// schrikt, een landschap en een silhouet voor elke naam, en Hunter's Mark op de server.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const JA = require('../lib/jacht'), KK = require('../lib/klassekrachten');
const RANGERS = Object.keys(require('../bronnen/class-progression.json').classes.Ranger.subclasses);
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
// Een doek dat telt wat er getekend wordt, en omvalt op een getal dat geen getal is.
let geteld = 0;
const pen = () => new Proxy({}, { set: () => true, get: (o, k) => (...a) => { geteld++; for (const x of a) if (typeof x === 'number') assert.ok(Number.isFinite(x), `${String(k)}(${a})`); return { addColorStop() {} }; } });
const doek = () => ({ width: 0, height: 0, getContext: () => pen() });
const c = { window: {}, globalThis: {}, console, document: { createElement: doek }, performance: { now: () => 0 }, setTimeout };
vm.runInNewContext(`${kaal('dobbel-subklassen.js')}
const W = (() => { ${kaal('subklasse.js')}\nreturn { meng, stijl, zoek }; })(); const { meng, stijl, zoek } = W;
const { woordVan } = (() => { ${kaal('sporen.js')}\nreturn { woordVan }; })();
const L = (() => { ${kaal('landschap.js')}\nreturn { PLEK, schilder, lijf, lijfVan, afdruk, VIER, DIER }; })(); const { lijf } = L;
const G = (() => { ${kaal('jagers.js')}\nreturn { JAGERS, jager, boogPunt, tekenBoog, puntVan }; })();
const V = (() => { ${kaal('jachtveld.js')}\nreturn { maakJacht, BREED, aardVan }; })();
this.uit = { L, G, V };`, c);
const { L, G, V } = c.uit;
const toeval = (z) => () => { z = (z * 1664525 + 1013904223) % 4294967296; return z / 4294967296; };
// Iemand die het spoor volgt (`vaart` in beelden per seconde), of iemand die heen en weer zwaait.
function jaagt(zaad, vorm, { vaart = 1.1, dichtbij = .35, max = 60, aard = 'sprong' } = {}) {
  const S = V.maakJacht(toeval(zaad), vorm); S.aard = aard; let vlucht = 0, ontwijkt = 0;
  for (let t = 0; t < max; t += 1 / 60) {
    const s = S.spoor.at(-1), d = S.ziet() ? S.af() : Math.sign(s.naar - S.kijk); S.schuif(Math.sign(d) * Math.min(Math.abs(d), (S.ziet() ? dichtbij : vaart) / 60));
    const uit = S.stap(1 / 60); if (uit === 'vlucht') vlucht++; if (uit === 'ontwijkt') ontwijkt++; assert.ok(S.prooi.x > .5 && S.prooi.x < V.BREED - .5, 'hij blijft waar je kunt kijken'); if (uit === 'raak') return { raak: true, t, vlucht, ontwijkt, S };
  }
  return { raak: false, t: max, vlucht, S };
}

describe('De regels van de jacht', () => {
  it('wie het spoor volgt vindt zijn doelwit altijd, ook op een telefoon', () => { for (const aard of ['sprong', 'duik', 'schijn']) for (const vorm of [.6, 1.2]) for (let z = 1; z <= 100; z++) { const r = jaagt(z * 7919, vorm, { aard }); assert.ok(r.ontwijkt >= 2 && r.ontwijkt <= 3, `${z}: ${r.ontwijkt} keer`); assert.ok(r.raak && r.t < 20, `${z}: ${r.t}`); assert.strictEqual(r.vlucht, 0); } });
  it('je begint ver weg, en alles past in het landschap', () => { for (let z = 1; z <= 150; z++) { const S = V.maakJacht(toeval(z * 31), .7); assert.ok(Math.abs(S.af()) > 1, 'hij mag niet meteen in beeld staan'); for (const p of S.plekken) assert.ok(p.x > .2 && p.x < V.BREED - .2); assert.strictEqual(S.spoor[0].van, S.kijk); assert.strictEqual(S.spoor[0].naar, S.prooi.x); } });
  it('wie vlak bij hem wild zwaait jaagt hem weg, en raakt nooit', () => {
    for (let z = 1; z <= 60; z++) { const S = V.maakJacht(toeval(z * 7919), .7); let k = 1, uit = null, was = 0; for (let i = 0; i < 1500 && uit !== 'vlucht'; i++) { if (i % 14 === 0) k = -k; S.schuif(S.ziet() ? k * .12 : Math.sign(S.af()) * .05); was = S.prooi.x; uit = S.stap(1 / 60); assert.notStrictEqual(uit, 'raak'); }
      assert.strictEqual(uit, 'vlucht'); assert.ok(Math.abs(S.plekken[S.prooi.i].x - was) > .8, 'een schrik is een heel eind verder'); assert.strictEqual(S.spoor.at(-1).naar, S.plekken[S.prooi.i].x, 'het spoor wijst naar waar hij nu zit'); }
  });
  it('je moet hem echt vasthouden: heel even is niet genoeg', () => { const S = V.maakJacht(toeval(5), .7); S.streken = []; S.kijk = S.mik = S.prooi.x; S.prooi.rust = 99; let t = 0; while (S.stap(1 / 60) !== 'raak') t += 1 / 60; assert.ok(t > 1 && t < 2, t); const Q = V.maakJacht(toeval(5), .7); Q.streken = []; Q.kijk = Q.mik = Q.prooi.x; Q.prooi.rust = 99; for (let i = 0; i < 40; i++) Q.stap(1 / 60); const half = Q.focus; Q.kijk = Q.mik = Q.prooi.x + .4; for (let i = 0; i < 20; i++) Q.stap(1 / 60); assert.ok(half > .3 && Q.focus < half); });
});

describe('Een doelwit dat je doorheeft', () => {
  const opHem = (z, aard) => { const S = V.maakJacht(toeval(z), .7); S.aard = aard; S.kijk = S.mik = S.prooi.x; S.prooi.rust = 99; return S; };
  const tot = (S, wat) => { for (let i = 0; i < 1200; i++) if (S.stap(1 / 60) === wat) return; assert.fail(`${wat} kwam niet`); };
  it('ontwijkt je zolang hij streken heeft: wie niet meebeweegt raakt niets', () => { for (let z = 1; z <= 60; z++) { const S = opHem(z * 31, 'sprong'); let ont = 0; for (let i = 0; i < 260; i++) { const uit = S.stap(1 / 60); assert.notStrictEqual(uit, 'raak'); if (uit === 'ontwijkt') ont++; } assert.ok(ont >= 1); } });
  it('blijft in beeld, en het spoor wijst naar waar hij neerkomt', () => { for (let z = 1; z <= 90; z++) { const S = opHem(z * 31, ['sprong', 'duik', 'schijn'][z % 3]); tot(S, 'ontwijkt'); const eind = S.spoor.at(-1).naar; tot(S, 'staat'); assert.strictEqual(S.prooi.x, eind); assert.ok(Math.abs(S.af()) > .08 && S.ziet(), S.af()); assert.strictEqual(S.prooi.hoog, 0); } });
  it('terwijl hij weggeduikt zit valt er niets te richten', () => { let gezien = 0; for (let z = 1; z <= 60; z++) { const S = opHem(z * 31, 'duik'); tot(S, 'ontwijkt'); if (S.prooi.sprong.soort !== 'duik') continue; for (let i = 0; i < 12; i++) S.stap(1 / 60); assert.ok(S.prooi.laag > .5); const f = S.focus; S.kijk = S.mik = S.prooi.x; S.stap(1 / 60); assert.ok(S.focus <= f); gezien++; } assert.ok(gezien > 20); });
  it('is na zijn laatste streek buiten adem', () => { const r = jaagt(7919, .7); assert.strictEqual(r.S.streken.length, 0); assert.ok(r.S.prooi.moe); });
  it('elk lijf heeft een eigen streek', () => { for (const s of [...Object.keys(L.VIER), 'mens', 'reus', 'draak', 'drab', 'oog', 'geest', 'spin', 'slang', 'vogel']) assert.ok(['sprong', 'duik', 'schijn'].includes(V.aardVan(s)), s); assert.deepStrictEqual(['hert', 'klein', 'mens'].map(V.aardVan), ['sprong', 'duik', 'schijn']); });
  it('het scherm geeft het lijf door en zegt wat er gebeurt', () => { const lus = lees('public', 'js', 'jacht.js').split('function _lus(')[1].split('\n}')[0]; assert.match(lus, /_S\.aard = aardVan\(_beeld\.soort\(\)\); const uit = _S\.stap/); assert.match(lus, /uit === 'ontwijkt'/); assert.match(lus, /prooi\.moe && !_moe/); });
});

describe('Het landschap en wie er loopt', () => {
  it('kent precies de plekken van de server, en schildert ze allemaal', () => { assert.deepStrictEqual(Object.keys(L.PLEK), JA.PLEKKEN); for (const p of JA.PLEKKEN) { geteld = 0; const S = V.maakJacht(toeval(3), .7), g = L.schilder(p, toeval(3), 600, 400, S.breed, S.plekken); assert.strictEqual(g.lagen.length, g.gang.length); assert.ok(geteld > 800, `${p}: ${geteld}`); } });
  it('een naam geeft het goede silhouet', () => {
    const goed = { 'Dire Wolf': 'wolf', Leeuw: 'kat', 'Brown Bear': 'beer', Rat: 'klein', Elk: 'hert', Warhorse: 'paard', Mammoth: 'kolos', Crocodile: 'hagedis', 'Giant Frog': 'kikker', 'Blood Hawk': 'vogel', 'Giant Spider': 'spin', 'Giant Scorpion': 'spin', 'Constrictor Snake': 'slang', 'Hill Giant': 'reus', Ogre: 'reus', 'Young Red Dragon': 'draak', 'Black Pudding': 'drab', Beholder: 'oog', Ghost: 'geest', Unicorn: 'paard', Boar: 'beer', Goblin: 'mens', 'Mevrouw de Wit': 'mens', '': 'mens' };
    for (const [n, s] of Object.entries(goed)) assert.strictEqual(L.lijfVan(n), s, n);
  });
  it('elk silhouet heeft ogen en een plek om te raken, stil en in beweging', () => { for (const s of [...Object.keys(L.VIER), 'mens', 'reus', 'draak', 'drab', 'oog', 'geest', 'spin', 'slang', 'vogel']) for (const l of [0, 1]) { const r = L.lijf(pen(), s, 1.3, l, '#000000', '#ffffff'); assert.ok(r.ogen.length && r.hart[1] < 0, s); assert.ok(r.ogen.every(([, y]) => y < 0), s); L.afdruk(pen(), s, 5); } for (const s of Object.values(L.DIER)) assert.ok(L.VIER[s] || ['reus', 'vogel', 'spin', 'slang'].includes(s), s); });
});

describe('Elke subclass jaagt anders', () => {
  it('heeft een eigen boog en een eigen teken', () => { assert.ok(RANGERS.length >= 10); const ids = RANGERS.map(s => G.jager(s).id); assert.ok(ids.every(Boolean), ids.join()); assert.strictEqual(new Set(ids).size, RANGERS.length); assert.strictEqual(new Set(G.JAGERS.map(j => j.teken)).size, G.JAGERS.length); for (const s of RANGERS) for (const f of [0, 1]) { geteld = 0; const j = G.jager(s); j.bij(pen(), 1.2, f, j.S, .43); j.stof(pen(), 3); assert.ok(geteld > 4, s); } });
  it('zijn teken is licht genoeg om te gloeien', () => { for (const s of [...RANGERS, 'Zelfverzonnen', '']) { const k = G.jager(s).S.lijn, som = [1, 3, 5].reduce((n, i) => n + parseInt(k.slice(i, i + 2), 16), 0); assert.ok(som > 330, `${s}: ${k}`); } });
  it('heeft een boog en een pijlpunt die niemand anders heeft', () => {
    const vormen = new Set(), punten = new Set();
    for (const s of [...RANGERS, '']) { const j = G.jager(s); punten.add(G.puntVan(j)); vormen.add([.2, .5, .8, 1].map(k => [...G.boogPunt(k, 0, j.boog), j.boog.d(k)].map(x => x.toFixed(3))).join()); for (const f of [0, .5, 1]) { geteld = 0; G.tekenBoog(pen(), 1.2, f, j, .435, .2); assert.ok(geteld > 120, s); assert.ok(G.boogPunt(1, f, j.boog)[0] < .41, `${s}: past op een telefoon`); } }
    assert.strictEqual(vormen.size, RANGERS.length + 1); assert.strictEqual(punten.size, RANGERS.length + 1); assert.ok(!punten.has(undefined));
  });
  it('zonder subclass is het een gewone boog', () => { assert.strictEqual(G.jager('').bij, null); assert.strictEqual(G.jager('Zelfverzonnen').id, ''); });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-jg-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe("Hunter's Mark op de server", () => {
  let server, io, dm; const id = {}, tafel = [];
  const doe = (wie, b = {}) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'ranger', actie: 'mark', ...b }, dm);
  const kracht = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht.klassen.find(k => k.id === 'ranger');
  const los = (wie) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht/einde`, { klasse: 'ranger', actie: 'mark' }, dm);
  const token = async (t) => (await req(server, 'GET', '/api/combat', null, dm)).body.combatants.find(x => x.id === t);
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    const to = io.to.bind(io); io.to = (k) => { const kamer = to(k); if (String(k).startsWith('display:')) { const e = kamer.emit.bind(kamer); kamer.emit = (n, d) => { if (n === 'klasse:display') tafel.push(d); return e(n, d); }; } return kamer; };
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const maak = async (k, prof) => { id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, prof, dm); };
    await maak('jong', { klasse: 'Ranger', level: 1, wis: 14 }); await maak('oud', { klasse: 'Ranger', subclass: 'Winter Walker', level: 20, wis: 14 }); await maak('vechter', { klasse: 'Ranger', level: 9 });
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('rekent de duur, de steen en wat er per level bij komt', () => { assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 9].map(JA.duur), ['1 uur', '1 uur', '1 uur', '8 uur', '8 uur', '24 uur', '24 uur']); assert.deepStrictEqual([1, 19, 20].map(JA.dobbel), ['1d6', '1d6', '1d10']); assert.deepStrictEqual([12, 13, 17, 20].map(l => JA.extra(l).length), [0, 1, 2, 3]); assert.ok(JA.extra(20).every(x => x.tekst.length > 20)); assert.strictEqual(JA.tekst().length, 2); });
  it('zonder doelwit valt er niets te raken of mee te nemen', async () => { assert.strictEqual((await doe('jong', { actie: 'raak' })).status, 409); assert.strictEqual((await doe('jong', { actie: 'volg', tekst: 'Wolf' })).status, 409); assert.strictEqual((await kracht('jong')).jacht.prooi, null); });
  it('markeren kost een use, raken en verhuizen niet', async () => {
    const r = await doe('jong', { tekst: 'Oude beer', plek: 'moeras', zaad: 77 }); assert.strictEqual(r.status, 200); let k = await kracht('jong'); assert.strictEqual(k.bronnen[0].over, 1);
    assert.deepStrictEqual(k.jacht.prooi, { naam: 'Oude beer', id: '', plek: 'moeras', zaad: 77, duur: '1 uur', gevallen: false }); assert.strictEqual(k.jacht.plek, 'moeras');
    assert.deepStrictEqual(tafel.at(-1).jacht, { id: 'mark', plek: 'moeras', zaad: 77, doel: 'Oude beer', duur: '1 uur' });
    const u = (await doe('jong', { actie: 'raak' })).body.uitkomst; assert.strictEqual(u.worpen.length, 1); assert.ok(u.getal >= 1 && u.getal <= 6); assert.match(u.tekst, /Force damage/); assert.strictEqual(tafel.at(-1).jacht.doel, 'Oude beer');
    assert.strictEqual((await doe('jong')).status, 409, 'je hebt er al een');
    assert.strictEqual((await doe('jong', { actie: 'volg', tekst: 'Jonge beer', plek: '../../etc', zaad: 'x' })).status, 200); k = await kracht('jong'); assert.strictEqual(k.bronnen[0].over, 1); assert.deepStrictEqual([k.jacht.prooi.naam, k.jacht.prooi.plek, k.jacht.prooi.zaad], ['Jonge beer', 'moeras', 1]);
    await los('jong'); assert.strictEqual((await kracht('jong')).jacht.prooi, null);
  });
  it('is Favored Enemy op, dan kan het met een slot, en dat duurt langer', async () => {
    assert.strictEqual((await doe('oud', { slot: 5, tekst: 'Wyvern' })).status, 200); let k = await kracht('oud'); assert.strictEqual(k.bronnen[0].over, 6, 'een slot laat Favored Enemy staan'); assert.strictEqual(k.jacht.prooi.duur, '24 uur'); const s5 = (q) => q.jacht.slots.find(s => s.level === 5)?.over || 0; const was = s5(k); assert.strictEqual(k.pad, 'Winter Walker'); await los('oud');
    await doe('oud', { slot: 5 }); assert.strictEqual(s5(await kracht('oud')), was - 1); await los('oud'); assert.strictEqual((await doe('oud', { slot: 9 })).status, 409);
    for (let i = 0; i < 6; i++) { assert.strictEqual((await doe('oud')).status, 200, 'een prooi hoeft geen naam'); await los('oud'); } assert.strictEqual((await doe('oud')).status, 409); k = await kracht('oud'); assert.ok(k.acties.find(a => a.id === 'mark').beschikbaar, 'er zijn nog slots'); assert.strictEqual((await doe('oud', { slot: 1 })).status, 200);
    for (let i = 0; i < 30; i++) { const g = (await doe('oud', { actie: 'raak' })).body.uitkomst; assert.strictEqual(g.formule, '1d10'); assert.ok(g.getal <= 10); }
  });
  it('in een gevecht verhuist het merkteken van token naar token', async () => {
    const mon = (n) => ({ id: n, name: n, type: 'monster', hp: 9, maxHp: 9, conditions: [] }); await req(server, 'PUT', '/api/combat', { active: true, round: 1, currentTurn: 0, combatants: [{ id: 'p', entityId: id.vechter, name: 'vechter', type: 'player', hp: 20, maxHp: 20, conditions: [] }, mon('wolf'), mon('ork')] }, dm);
    assert.strictEqual((await doe('vechter', { doel: 'wolf' })).status, 200); assert.ok((await token('wolf')).conditions.includes('hunters-mark')); assert.ok((await token('p')).conditions.includes('concentration'));
    assert.strictEqual((await doe('vechter', { actie: 'volg', doel: 'ork' })).status, 200); assert.ok(!(await token('wolf')).conditions.includes('hunters-mark')); assert.ok((await token('ork')).conditions.includes('hunters-mark')); assert.ok((await token('p')).conditions.includes('concentration'), 'je houdt gewoon Concentration'); assert.strictEqual((await kracht('vechter')).jacht.prooi.naam, 'ork');
    const g = (await req(server, 'GET', '/api/combat', null, dm)).body; g.combatants.find(x => x.id === 'ork').hp = 0; await req(server, 'PUT', '/api/combat', g, dm); assert.strictEqual((await kracht('vechter')).jacht.prooi.gevallen, true);
    await los('vechter'); assert.ok(!(await token('p')).conditions.includes('concentration')); assert.ok(!(await token('ork')).conditions.includes('hunters-mark'));
  });
  it('heeft geen eigen knop op het blad, en leest `pad`', () => { assert.deepStrictEqual(KK.KLASSEN.ranger.acties.map(a => [a.id, !!a.jacht]), [['raak', true], ['volg', true], ['mark', true]]); assert.match(lees('public', 'js', 'klassekracht.js'), /_actiesHtml\(k, k\.acties\.filter\(a => !a\.sub[^)]*!a\.jacht/); const s = lees('public', 'js', 'jacht.js'); assert.match(s, /ranger\(\)\.pad\b/); assert.doesNotMatch(s, /ranger\(\)\??\.sub\b/); });
});
