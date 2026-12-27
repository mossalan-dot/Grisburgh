// De kleine lettertjes van de Warlock: een contract dat altijd klopt, een handtekening
// die bewaard blijft, en de gunsten van je patron op de server.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), fs = require('fs'), path = require('path'), vm = require('vm');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const LT = require('../lib/lettertjes'), KK = require('../lib/klassekrachten');
const PATRONS = Object.keys(require('../bronnen/class-progression.json').classes.Warlock.subclasses);
const kaal = (f) => lees('public', 'js', f).replace(/^import .*$/gm, '').replace(/^export /gm, '');
const c = { window: {}, console }; 
vm.runInNewContext(`${kaal('sigil.js')}
const P = (() => { ${kaal('patron.js')}\nreturn { patronVan, PATRONEN }; })();
const G = (() => { ${kaal('ganzenveer.js')}\nreturn { inkt, krabbel, lengte }; })();
const C = (() => { ${kaal('clausules.js')}\nreturn { maakContract, stem, ADDER, SCHRAP, WIJK, EIGEN }; })();
this.uit = { P, G, C };`, c);
const { P, G, C } = c.uit, plat = (x) => JSON.parse(JSON.stringify(x));

describe('Het papier', () => {
  it('elk contract eindigt met één handtekening, na precies het aantal plekken dat de server vraagt', () => {
    for (let z = 0; z < 300; z++) for (const n of [2, 3, 4, 5]) {
      const { blokken, el } = C.maakContract({ patron: 'Fiend', stappen: n, zaad: z }), v = blokken.filter(b => b.soort === 'veld').map(b => b.veld);
      assert.strictEqual(v.length, n + 1); assert.strictEqual(v.at(-1), 'hand'); assert.strictEqual(new Set(v).size, v.length, `${z}: ${v}`); assert.ok(el > 20);
      assert.strictEqual(v.includes('onderpand'), n > 2, 'midden in een beurt hoef je niets te kiezen');
      assert.strictEqual(blokken[0].soort, 'artikel'); const t = blokken.filter(b => b.soort === 'artikel').map(b => b.tekst); assert.strictEqual(new Set(t).size, t.length, 'geen artikel staat er twee keer');
      for (const b of blokken) for (const [k, w] of Object.entries(b)) assert.ok(w !== undefined && w !== null, `${b.veld}.${k}`);
    }
  });
  it('zelfde zaad is hetzelfde papier, een ander zaad niet', () => { const m = (z) => JSON.stringify(C.maakContract({ patron: 'Genie', stappen: 4, zaad: z })); assert.strictEqual(m('a'), m('a')); assert.notStrictEqual(m('a'), m('b')); });
  it('elke patron uit de seed heeft een eigen stem, en begint met een eigen artikel', () => {
    for (const s of PATRONS) { const p = P.patronVan(s); assert.ok(C.EIGEN[p.naam], `${s} → ${p.naam}`); const b = C.maakContract({ patron: p.naam, stappen: 3, zaad: 'x' }).blokken[0]; assert.ok(C.EIGEN[p.naam].art.includes(b.tekst), s); }
    assert.strictEqual(C.stem('Pact van de Kelder'), C.EIGEN['']);
    for (const [n, e] of Object.entries(C.EIGEN)) { assert.strictEqual(e.art.length, 3, n); assert.strictEqual(e.pand.length, 3, n); for (const k of ['hoi', 'au', 'slot']) assert.ok(e[k].length <= 56, `${n}.${k} past niet op één regel`); for (const x of e.pand) assert.ok(x.length <= 80); }
  });
});

describe('De ganzenveer', () => {
  it('een brede pen: schuin omhoog is dun, schuin omlaag is dik', () => {
    const breedte = (s) => { const [a, b, , d] = G.inkt([s]).match(/-?[\d.]+ -?[\d.]+/g).map(p => p.split(' ').map(Number)); const l = Math.hypot(s[2] - s[0], s[3] - s[1]); return Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) / l; };
    assert.ok(breedte([0, 60, 60, 60 - 53]) < .4, 'met de pen mee'); assert.ok(breedte([0, 0, 53, 60]) > 3, 'ertegenin');
  });
  it('een krabbel past in het vak, hoort bij de naam en geldt als handtekening', () => {
    for (const n of ['Mira', 'Bram Kruik', 'X', 'Bartholomeus van den Berg', '']) { const k = plat(G.krabbel(n)); for (const s of k) s.forEach((v, i) => assert.ok(Number.isInteger(v) && v >= 0 && v <= (i % 2 ? 100 : 300), `${n}: ${v}`)); assert.deepStrictEqual(LT.hand(k), k, n); assert.deepStrictEqual(plat(G.krabbel(n)), k); }
    assert.notDeepStrictEqual(plat(G.krabbel('Mira')), plat(G.krabbel('Bram')));
  });
  it('halverwege staat er minder inkt dan aan het eind', () => { const k = G.krabbel('Mira'); assert.strictEqual(G.inkt(k, { deel: 0 }), ''); const half = G.inkt(k, { deel: .5 }); assert.ok(half && G.inkt(k).startsWith(half.slice(0, half.lastIndexOf('M'))) && half.length < G.inkt(k).length); });
});

describe('Een handtekening op de server', () => {
  it('neemt alleen strepen aan', () => {
    for (const x of [null, 'x', [], [[]], [[1, 2]], [[1, 2, 3]], [['a', 'b', 'c', 'd']], [{}], [[10, 10, 12, 12]], Array(25).fill([0, 0, 90, 90]), [Array(1002).fill(5)]]) assert.strictEqual(LT.hand(x), null, JSON.stringify(x)?.slice(0, 40));
    assert.deepStrictEqual(LT.hand([[-5, 20.4, 900, 400]]), [[0, 20, 300, 100]]);
  });
});

describe('Wat je patron geeft', () => {
  const p = { klasse: 'Warlock', cha: 18 }, def = (sub, lvl) => KK.definitie('warlock', { ...p, subclass: sub, level: lvl }, false);
  it('Eldritch Blast en Dark One\'s Blessing blijven een knop; de rest vraag je op papier', () => { const los = def('Fiend Patron', 20).acties.filter(a => !a.contract).map(a => a.id); assert.deepStrictEqual(los.sort(), ['blast', 'blessing', 'hurl-terug']); });
  it('elke gunst heeft een naam, een uitleg en een bron die bestaat', () => { for (const s of PATRONS) { const d = def(s, 20); for (const a of d.acties.filter(x => x.contract)) { assert.ok(d.bronnen[a.bron].max(20, { ...p, _totaalLevel: 20 }) > 0, `${s}: ${a.id}`); assert.ok(a.regel || a.effecten || a.dobbels || a.formule, a.id); assert.ok(LT.stappen(a.id) >= 2); } } });
  it('Mystic Arcanum komt op 11, 13, 15 en 17', () => assert.deepStrictEqual(def('', 20).acties.filter(a => /^arcanum/.test(a.id)).map(a => a.vanaf), [11, 13, 15, 17]));
  it('de regeltekst komt uit de SRD', () => { assert.match(LT.tekst('cunning', 2)[0].tekst, /esoteric rite/); assert.strictEqual(LT.tekst('cunning', 2).length, 1); assert.strictEqual(LT.tekst('cunning', 20).length, 2); assert.match(LT.tekst('arcanum7', 13)[0].tekst, /arcanum/); assert.deepStrictEqual(LT.tekst('curse', 5), []); });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-lt-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const req = (server, method, p, body, cookie) => new Promise((resolve, reject) => {
  const json = body ? JSON.stringify(body) : null;
  const r = http.request({ method, hostname: 'localhost', port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
    let d = ''; res.on('data', x => d += x); res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
  });
  r.on('error', reject); if (json) r.write(json); r.end();
});
describe('Een verzoek indienen', () => {
  let server, io, dm; const id = {}, tafel = [], bestand = () => path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json');
  const doe = (wie, actie, b = {}) => req(server, 'POST', `/api/characters/${id[wie]}/klassekracht`, { klasse: 'warlock', actie, ...b }, dm);
  const kracht = async (wie) => (await req(server, 'GET', `/api/characters/${id[wie]}/klassekracht`, null, dm)).body.kracht.klassen.find(k => k.id === 'warlock');
  const over = async (wie, k) => (await kracht(wie)).bronnen.find(b => b.key === k)?.over, KRUL = [[10, 80, 60, 20, 110, 80, 200, 30]];
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r));
    const to = io.to.bind(io); io.to = (k) => { const kamer = to(k); if (String(k).startsWith('display:')) { const e = kamer.emit.bind(kamer); kamer.emit = (n, d) => { if (n === 'klasse:display') tafel.push(d); return e(n, d); }; } return kamer; };
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    for (const [k, sub, level] of [['fiend', 'Fiend Patron', 14], ['oud', 'Great Old One Patron', 20], ['licht', 'Celestial Patron', 5], ['kling', 'The Hexblade', 5], ['groen', '', 1]]) {
      id[k] = (await req(server, 'POST', '/api/entities/personages', { name: k, subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id; await req(server, 'PATCH', `/api/player-profile/${id[k]}`, { klasse: 'Warlock', subclass: sub, level, cha: 18 }, dm);
      const d = JSON.parse(fs.readFileSync(bestand(), 'utf8')); d.playerHp = { ...d.playerHp, [id[k]]: { current: 5, max: 50 } }; d.playerSpellSlots = { ...d.playerSpellSlots, [id[k]]: k === 'licht' ? { 3: { max: 2, used: 0 } } : { 5: { max: 4, used: 4 } } }; fs.writeFileSync(bestand(), JSON.stringify(d));
    }
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('Magical Cunning geeft de helft terug, en vanaf level 20 alles', async () => {
    assert.match((await doe('fiend', 'cunning')).body.uitkomst.tekst, /^2 spell slots terug/); assert.match((await doe('oud', 'cunning')).body.uitkomst.tekst, /^4 spell slots terug/);
    assert.strictEqual((await doe('fiend', 'cunning')).status, 409);
  });
  it('staan je slots nog vol, dan zegt het papier dat vóór je tekent', async () => { const a = (await kracht('licht')).acties.find(x => x.id === 'cunning'); assert.strictEqual(a.beschikbaar, false); assert.match(a.waarom, /nog vol/); });
  it('je handtekening blijft bewaard en gaat met je onderpand naar de tafel', async () => {
    await doe('fiend', 'luck', { hand: KRUL, onderpand: 'De linkerhelft van uw schaduw' }); assert.deepStrictEqual((await kracht('fiend')).lettertjes.hand, KRUL);
    const t = tafel.at(-1); assert.deepStrictEqual(t.contract, { id: 'luck', hand: KRUL, onderpand: 'De linkerhelft van uw schaduw' }); assert.strictEqual(t.pad, 'Fiend Patron');
    await doe('fiend', 'luck', { hand: 'onzin' }); assert.deepStrictEqual((await kracht('fiend')).lettertjes.hand, KRUL, 'onzin wist hem niet'); assert.deepStrictEqual(tafel.at(-1).contract.hand, KRUL);
  });
  it("Dark One's Own Luck rolt een d10 en telt zijn uses", async () => { assert.strictEqual(await over('fiend', 'luck'), 2); const u = (await doe('fiend', 'luck')).body.uitkomst; assert.ok(u.getal >= 1 && u.getal <= 10); assert.doesNotMatch(u.tekst, /undefined/); });
  it('Hurl Through Hell doet 8d10 Psychic, en komt voor een spell slot terug', async () => {
    const u = (await doe('fiend', 'hurl')).body.uitkomst; assert.strictEqual(u.worpen.length, 8); assert.match(u.tekst, /Psychic damage · Charisma save DC \d+/); assert.strictEqual((await doe('fiend', 'hurl')).status, 409);
    assert.strictEqual((await doe('fiend', 'hurl-terug', { slot: 5 })).status, 200); assert.strictEqual(await over('fiend', 'hurl'), 1);
  });
  it('Mystic Arcanum onthoudt welke spreuk je koos', async () => { const u = (await doe('fiend', 'arcanum6', { tekst: 'Eyebite' })).body.uitkomst; assert.strictEqual(u.tekst, 'Eyebite'); assert.deepStrictEqual((await kracht('fiend')).lettertjes.arcana, { arcanum6: 'Eyebite' }); assert.strictEqual((await doe('fiend', 'arcanum8')).status, 409, 'die krijg je pas op 15'); });
  it('Healing Light geneest een ander met zoveel d6 als je kiest', async () => { const u = (await doe('licht', 'light', { doel: id.groen, bedrag: 3 })).body.uitkomst; assert.strictEqual(u.worpen.length, 3); assert.strictEqual(await over('licht', 'light'), 3); assert.strictEqual((await doe('licht', 'light', { doel: id.groen, bedrag: 9 })).status, 400); });
  it("Hexblade's Curse loopt door tot het gevecht voorbij is", async () => { const r = await doe('kling', 'curse', { tekst: 'Ork' }); assert.strictEqual(r.status, 200); const k = await kracht('kling'); assert.strictEqual(k.actief[0].doelNaam, 'Ork'); assert.match(k.actief[0].effecten.join(), /\+3 damage/); });
  it('level 1 heeft nog niets te vragen', async () => assert.deepStrictEqual((await kracht('groen')).lettertjes.gunsten, []));
  it('krijgt geen eigen knop op het blad, en verstuurt op één plek', () => {
    const k = lees('public', 'js', 'klassekracht.js'); assert.strictEqual((k.match(/_actiesHtml\(k, k\.acties\.filter\(a => [^)]*!a\.contract/g) || []).length, 2);
    const s = lees('public', 'js', 'lettertjes.js'); assert.strictEqual((s.match(/api\.post\(/g) || []).length, 1); const d = s.slice(s.indexOf('async function _dien('), s.indexOf('export function openen(')); assert.match(d, /api\.post\(/); assert.ok(d.indexOf("classList.add('is-zegel')") < d.indexOf('api.post('), 'eerst het zegel');
    for (const v of ['vink', 'vinken', 'wijk', 'onderpand', 'adder', 'schrap', 'paraaf', 'duim', 'hand']) assert.match(s, new RegExp(`\\n  ${v}\\(el, b, af\\)`), v); assert.strictEqual((s.match(/el\._vul = /g) || []).length, 9, 'elk veld kan ook zonder vinger');
  });
});
