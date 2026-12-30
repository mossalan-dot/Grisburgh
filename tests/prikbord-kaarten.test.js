// Schuiven en zoomen (`doek.js`), het prikbord, de plekkenlijst en wat de server een speler over kaarten vertelt.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const lees = (...p) => fs.readFileSync(path.join(__dirname, '..', 'public', ...p), 'utf8');
const laad = (f) => import('data:text/javascript;base64,' + Buffer.from(lees('js', f)).toString('base64'));
const stuk = (s, van, tot) => { const i = s.indexOf(van); assert.ok(i >= 0, van); return s.slice(i, s.indexOf(tot, i + van.length)); };
let D, P, L;
before(async () => { [D, P, L] = await Promise.all(['doek.js', 'prikbord.js', 'plekken.js'].map(laad)); });
const bijna = (a, b, w) => assert.ok(Math.abs(a - b) < 1e-6, `${w || ''} ${a} is geen ${b}`);

describe('Rekenen met een doek', () => {
  it('past alles in beeld, onder de balk', () => {
    const s = D.past(400, 800, 1000, 500, { rand: 10, boven: 60 }); bijna(s.z, .38); bijna(s.x, 10); bijna(s.y, 60 + (740 - 190) / 2);
    assert.equal(D.past(4000, 4000, 100, 100).z, 1, 'een klein bord wordt niet opgeblazen');
  });
  it('houdt het punt onder je vinger op zijn plek', () => {
    const s = { x: 30, y: -20, z: 1 }, n = D.omPunt(s, 2.5, 200, 100), op = (q, p, a) => (p - q[a]) / q.z; bijna(op(s, 200, 'x'), op(n, 200, 'x')); bijna(op(s, 100, 'y'), op(n, 100, 'y'));
    const k = D.knijp(s, [100, 100], [200, 100], [80, 140], [280, 140], .1, 9); bijna(k.z, 2); bijna(op(s, 150, 'x'), op(k, 180, 'x')); bijna(op(s, 100, 'y'), op(k, 140, 'y'));
    assert.equal(D.knijp(s, [0, 0], [10, 0], [0, 0], [900, 0], .1, 5).z, 5, 'niet verder dan het maximum');
  });
  it('laat altijd een stuk in beeld', () => { const s = D.klem({ x: -9999, y: 9999, z: 1 }, 400, 300, 1000, 500, 90); assert.deepEqual(s, { x: 90 - 1000, y: 210, z: 1 }); });
});

// Een venster dat de browser naspeelt: genoeg om er met vingers aan te zitten.
const venster = () => { const v = new EventTarget(); v.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 300 }); return v; };
const geef = (naar, type, id, x, y, soort = 'touch') => { const e = new Event(type, { cancelable: true, bubbles: true }); Object.assign(e, { pointerId: id, clientX: x, clientY: y, pointerType: soort, button: 0 }); naar.dispatchEvent(e); return e; };
describe('Een doek onder je vingers', () => {
  let oude; const W = new EventTarget();
  before(() => { oude = [globalThis.addEventListener, globalThis.matchMedia]; globalThis.addEventListener = W.addEventListener.bind(W); globalThis.matchMedia = () => ({ matches: true }); });
  after(() => { [globalThis.addEventListener, globalThis.matchMedia] = oude; });
  const maak = (o = {}) => { const v = venster(), d = D.maakDoek(v, { zet() {}, maat: () => [400, 300], ...o }); return { v, d }; };
  const klik = (v) => !geef(v, 'click', 1, 0, 0).defaultPrevented;
  it('schuift met een vinger, en de klik erna telt niet', () => {
    const { v, d } = maak(); geef(v, 'pointerdown', 1, 100, 100); geef(W, 'pointermove', 1, 104, 100); assert.equal(d.stand.x, 0, 'een trillende vinger schuift nog niet');
    geef(W, 'pointermove', 1, 150, 130); geef(W, 'pointerup', 1, 150, 130); assert.deepEqual([d.stand.x, d.stand.y], [50, 30]); assert.equal(klik(v), false);
    geef(v, 'pointerdown', 1, 100, 100); geef(W, 'pointerup', 1, 100, 100); assert.equal(klik(v), true, 'een gewone tik opent wel');
  });
  it('knijpt met twee vingers en breekt dan af waar je mee bezig was', () => {
    let af = 0; const { v, d } = maak({ pak: () => true, stop: () => af++ }); geef(v, 'pointerdown', 1, 150, 150); geef(v, 'pointerdown', 2, 250, 150); assert.equal(af, 1);
    geef(W, 'pointermove', 1, 100, 150); geef(W, 'pointermove', 2, 300, 150); bijna(d.stand.z, 2); geef(W, 'pointerup', 1, 100, 150); geef(W, 'pointerup', 2, 300, 150);
  });
  it('pakt met een vinger pas iets op als je het vasthoudt, en met een muis meteen', async () => {
    const l = [], { v, d } = maak({ pak: () => ({ houd: true, op: () => l.push('op'), beweeg: (x) => l.push(x), los: (b) => l.push(b) }) });
    geef(v, 'pointerdown', 1, 100, 100); geef(W, 'pointermove', 1, 140, 100); geef(W, 'pointerup', 1, 140, 100); assert.equal(d.stand.x, 40); assert.ok(!l.includes(40));
    l.length = 0; geef(v, 'pointerdown', 1, 100, 100); await new Promise(r => setTimeout(r, 380)); geef(W, 'pointermove', 1, 140, 100); geef(W, 'pointerup', 1, 140, 100); assert.deepEqual(l, ['op', 40, true]); assert.equal(d.stand.x, 40);
    l.length = 0; geef(v, 'pointerdown', 1, 100, 100, 'mouse'); geef(W, 'pointermove', 1, 120, 100, 'mouse'); geef(W, 'pointerup', 1, 120, 100, 'mouse'); assert.deepEqual(l, [20, true]);
  });
  it('zoomt met dubbeltikken, behalve waar dat iets anders betekent', () => {
    const twee = (v) => { for (let i = 0; i < 2; i++) { geef(v, 'pointerdown', 1, 90, 90); geef(W, 'pointerup', 1, 90, 90); } };
    const a = maak(); twee(a.v); assert.equal(a.d.stand.z, 2); const b = maak({ dubbel: () => false }); twee(b.v); assert.equal(b.d.stand.z, 1);
  });
  it('luistert niet meer als het scherm weg is', () => { const { v, d } = maak(); d.weg(); geef(v, 'pointerdown', 1, 0, 0); geef(W, 'pointermove', 1, 90, 0); assert.equal(d.stand.x, 0); });
  it('is wat alle drie de schermen gebruiken', () => { for (const f of ['render-relatiemap.js', 'render-kaart.js', 'render-dungeon.js']) { const s = lees('js', f); assert.match(s, /maakDoek\(/, f); assert.doesNotMatch(s, /addEventListener\('(wheel|mousedown|touchstart)'/, f); } });
});

describe('Hoe het prikbord eruitziet', () => {
  const A = { id: 'a', entityId: 'e1', entityType: 'personages', entityName: "Jan d'Oud", x: 0, y: 0 }, B = { id: 'b', text: 'Wie heeft de sleutel?', x: 400, y: 0 };
  it('hangt een nieuw kaartje nooit over een ander, en zo dichtbij als kan', () => {
    const l = []; for (let i = 0; i < 25; i++) l.push(P.vrijePlek(l, 0, 0)); assert.deepEqual(l[0], { x: 0, y: 0 });
    for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= P.BREED || Math.abs(a.y - b.y) >= 150); assert.ok(l.every(p => Math.hypot(p.x, p.y) < 900));
  });
  it('zet het briefje van een draad op het stuk dat je kunt zien', () => {
    for (const b of [[400, 0], [30, 210], [-300, 260]]) { const p = P.draad(A, { x: b[0], y: b[1] }), in_ = (k) => p.x > k.x && p.x < k.x + P.BREED && p.y > k.y && p.y < k.y + 150; assert.ok(!in_(A) && !in_({ x: b[0], y: b[1] }), String(b)); }
  });
  it('legt een briefje nooit over een kaartje of over een ander briefje', () => {
    const dicht = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 160, y: 30 }, { id: 'c', x: 80, y: 200 }], e = [['a', 'b'], ['b', 'c'], ['a', 'c']].map(([from, to], i) => ({ id: 'e' + i, from, to, label: 'gevonden op zijn boot' }));
    const l = [...P.dradenHtml(e, dicht).briefjes.matchAll(/left:(-?\d+)px;top:(-?\d+)px/g)].map(m => [+m[1], +m[2]]); assert.equal(l.length, 3);
    for (const [x, y] of l) assert.ok(!dicht.some(k => x + 70 > k.x && x - 70 < k.x + P.BREED && y + 20 > k.y && y - 20 < k.y + 150), `${x},${y}`);
    for (const [i, a] of l.entries()) for (const b of l.slice(i + 1)) assert.ok(Math.abs(a[0] - b[0]) >= 140 || Math.abs(a[1] - b[1]) >= 40);
    const los = P.draad(dicht[0], { x: 500, y: 0 }); assert.deepEqual((({ x, y }) => [x, y])(P.briefjePlek(los, 'waard', [])), [los.x, los.y], 'met ruimte ligt het op de draad');
  });
  it('zoekt ook in aantekeningen en op draden, zonder op accenten te letten', () => {
    const e = [{ from: 'a', to: 'b', label: 'geliefde' }]; assert.ok(P.raak('', A)); assert.ok(P.raak('jan oud', A)); assert.ok(P.raak('Café', { ...A, notes: 'in het cafe' })); assert.ok(P.raak('geliefde', B, e)); assert.ok(!P.raak('jan weg', A));
  });
  it('toont van een onbekend kaartje geen naam en geen deur', () => {
    const n = { id: 'c', entityId: 'e9', entityType: 'personages', entityName: '', onbekend: true, x: 0, y: 0 }, h = P.kaartHtml(n) + P.paneelHtml({ nodes: [n], edges: [] }, 'c'); assert.match(h, /Nog onbekend/); assert.doesNotMatch(h, /_pb\.open/);
    assert.match(P.paneelHtml({ nodes: [A], edges: [] }, 'a'), /_pb\.open/);
  });
  it('schrijft een aantekening bij het kaartje waar je hem typte', () => {
    assert.match(P.paneelHtml({ nodes: [A], edges: [] }, 'a'), /_pb\.typ\('node','a','notes',this\.value\)/);
    const f = lees('js', 'render-relatiemap.js'); assert.doesNotMatch(f, /setTimeout\([^)]*=>[^)]*_sel\b[^)]*notes/);
  });
  it('laat een draad naar niets weg', () => { assert.equal(P.dradenHtml([{ id: 'x', from: 'a', to: 'weg', label: 'q' }], [A, B]).svg, ''); assert.match(P.dradenHtml([{ id: 'x', from: 'a', to: 'b', label: '<b>' }], [A, B]).briefjes, /&lt;b&gt;/); });
});

describe('Plekken op een kaart', () => {
  it('toont alleen namen die nergens overheen vallen', () => {
    assert.deepEqual(L.namenPassen([{ x: 100, y: 100, b: 80 }, { x: 400, y: 100, b: 80 }]), [true, true]);
    assert.deepEqual(L.namenPassen([{ x: 100, y: 100, b: 80 }, { x: 150, y: 100, b: 80 }]), [true, false]);
    assert.deepEqual(L.namenPassen([{ x: 100, y: 100, b: 80 }, { x: 100, y: 150, b: 80 }]), [false, true], 'niet over een andere speld');
  });
  const o = { pins: [{ id: 'p1', locId: 'l1', locName: 'Zoutpakhuis', visibility: 'visible' }, { id: 'p2', locId: 'l2', visibility: 'vague' }, { id: 'p3', locId: 'l3', locName: 'Kapel', visibility: 'visible', pending: true, placedByName: 'Fenna' }], locaties: [{ id: 'l1', name: 'Zoutpakhuis', data: { locType: 'Pakhuis' } }, { id: 'l2', name: 'Galgenveld', data: { locType: 'Ruïne' } }, { id: 'l3', name: 'Kapel' }, { id: 'l4', name: 'Molen' }], vrij: [{ id: 'l4', name: 'Molen' }], icoon: () => '' };
  it('zet voor de DM de voorstellen bovenaan', () => { const g = L.groepen({ ...o, dm: true }); assert.deepEqual(g.map(x => x.sleutel), ['wacht', 'op', 'vrij']); assert.match(L.rijenHtml({ ...o, dm: true }), /data-doe="goed" data-id="p3"/); });
  it('verklapt een speler de naam of soort van een vage plek niet, en geeft geen DM-knoppen', () => { const h = L.rijenHtml({ ...o, dm: false }); assert.doesNotMatch(h, /Galgenveld|Ruïne|data-doe="(goed|weg)"/); assert.match(h, /Nog onbekend/); });
  it('zoekt op naam en op soort', () => { assert.equal(L.groepen({ ...o, dm: true, q: 'pakhuis' }).flatMap(g => g.rijen).length, 1); assert.match(L.rijenHtml({ ...o, dm: true, q: 'qqq' }), /Niets gevonden/); });
});

describe('Wat de server vertelt', () => {
  const DIR = path.join(os.tmpdir(), `grisburgh-test-kaarten-${process.pid}-${Date.now()}`); let server, io, U, dm, sp, gid, W, X, d1, d2, sharp;
  const vraag = (m, p, body, c) => fetch(U + p, { method: m, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(c ? { Cookie: c } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const js = async (...a) => (await vraag(...a)).json(), 
    // De sessie is pas bewaard als het hele antwoord binnen is.
    login = async (p, b) => { const r = await vraag('POST', p, { campagne: 'grisburgh', ...b }); await r.text(); return r.headers.get('set-cookie').split(';')[0]; };
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DIR; for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    ({ server, io } = require('../server')); await new Promise(r => server.listen(0, r)); U = `http://localhost:${server.address().port}`; try { sharp = require('sharp'); } catch { /* dan geen beeldtoets */ }
    dm = await login('/api/auth/login', { password: 'grisburgh-dm' }); const g = await js('GET', '/api/groups', null, dm); gid = g.activeGroup || g.groups[0].id; await vraag('PUT', `/api/groups/${gid}/password`, { password: 'proef1234' }, dm);
    const pc = await js('POST', '/api/entities/personages', { name: 'Verkenner', subtype: 'speler', data: { groep: gid } }, dm); sp = await login('/api/auth/player-login', { characterId: pc.id, password: 'proef1234' });
    W = await js('POST', '/api/entities/personages', { name: 'De Verrader', subtype: 'NPC', data: {} }, dm); X = await js('POST', '/api/entities/voorwerpen', { name: 'Bebloed mes', data: {} }, dm);
    const kamer = (id, x) => ({ id, name: `Kamer ${id}`, shape: 'rect', points: [[x, 0], [x + 50, 100]], conditions: [], dmNotes: 'geheim' });
    for (const n of [1, 2]) { const m = await js('POST', '/api/dungeons', { name: `Kelder ${n}`, description: 'Onder het huis' }, dm); if (n === 1) d1 = m.id || m.map.id; else d2 = m.id || m.map.id; }
    await vraag('PUT', `/api/dungeons/${d1}/rooms`, { rooms: [{ ...kamer('k1', 0), trapNaar: { mapId: d2, roomId: 'k1' } }, { ...kamer('k2', 50), trapNaar: { mapId: d2, roomId: 'k1' } }], connections: [] }, dm);
    await vraag('POST', `/api/dungeons/${d1}/grant-access`, { groupId: gid }, dm);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DIR, { recursive: true, force: true }); });
  const zicht = (s, e = W, t = 'personages') => vraag('PUT', `/api/entities/${t}/${e.id}/visibility`, { visibility: s }, dm), bord = (c) => js('GET', '/api/party-board', null, c);

  it('prikt een speler niets wat hij niet kent, en verdwijnt de naam als de DM het kaartje weghaalt', async () => {
    const n = { entityId: W.id, entityType: 'personages' }; assert.equal((await vraag('POST', '/api/party-board/node', n, sp)).status, 403); await zicht('visible');
    const r = await js('POST', '/api/party-board/node', { ...n, x: 40, y: 60 }, sp); assert.equal(r.entityName, 'De Verrader'); assert.equal(r.x, 40); assert.match(JSON.stringify(await bord(sp)), /De Verrader/);
    await zicht('hidden'); const b = await bord(sp); assert.doesNotMatch(JSON.stringify(b), /Verrader/); assert.equal(b.nodes[0].onbekend, true); assert.match(JSON.stringify(await bord(dm)), /De Verrader/);
  });
  it('biedt ook voorwerpen aan, en alleen bekende', async () => { const l = async () => (await js('GET', '/api/party-board/entities', null, sp)).map(e => e.name); assert.ok(!(await l()).includes('Bebloed mes')); await zicht('visible', X, 'voorwerpen'); assert.ok((await l()).includes('Bebloed mes')); });
  it('bewaart alleen het kaartje dat verschoof, en een kleur die een kleur is', async () => {
    const [a, b] = [await js('POST', '/api/party-board/node', { text: 'een', x: 1, y: 1 }, sp), await js('POST', '/api/party-board/node', { text: 'twee', x: 2, y: 2 }, sp)], uit = [], van = async (id) => (await bord(sp)).nodes.find(n => n.id === id);
    const echt = io.to; io.to = (...k) => { const r = echt.apply(io, k); return { emit: (t, d) => { uit.push([t, d]); return r.emit(t, d); } }; };
    await vraag('PUT', '/api/party-board/positions', { positions: { [a.id]: { x: 90, y: 91 }, weg: { x: 1, y: 1 }, [b.id]: { x: 'nee', y: 1 } } }, sp); io.to = echt;
    assert.deepEqual([(await van(a.id)).x, (await van(b.id)).x], [90, 2]); assert.deepEqual(uit.find(u => u[0] === 'party-board:plek')[1], { groepId: gid, positions: { [a.id]: { x: 90, y: 91 } } }); assert.ok(!uit.some(u => u[0] === 'party-board:updated'));
    await vraag('PUT', `/api/party-board/node/${a.id}`, { kleur: '#c9d6a8' }, sp); assert.equal((await van(a.id)).kleur, '#c9d6a8'); await vraag('PUT', `/api/party-board/node/${a.id}`, { kleur: 'red;x:url(//a)' }, sp); assert.equal((await van(a.id)).kleur, '');
  });
  it('geeft een doorgang pas mee uit een kamer die je kent, naar een kaart die je mag zien', async () => {
    const k = async () => (await js('GET', '/api/dungeons', null, sp)).find(m => m.id === d1); let m = await k(); assert.equal(m.description, 'Onder het huis'); assert.ok(m.rooms.every(r => !r.trapNaar && !r.name));
    await vraag('POST', `/api/dungeons/${d1}/reveal`, { roomId: 'k1', groupId: gid }, dm); m = await k(); assert.deepEqual(m.rooms.map(r => r.name), ['Kamer k1', '']); assert.ok(m.rooms.every(r => !r.trapNaar), 'die kelder kent hij nog niet');
    await vraag('POST', `/api/dungeons/${d2}/grant-access`, { groupId: gid }, dm); m = await k(); assert.ok(m.rooms[0].trapNaar); assert.ok(!m.rooms[1].trapNaar); assert.doesNotMatch(JSON.stringify(m), /geheim/);
  });
  it('bakt de mist in een geüploade plattegrond', async (t) => {
    if (!sharp) return t.skip('geen sharp'); const plaat = await sharp({ create: { width: 200, height: 100, channels: 3, background: '#ffffff' } }).png().toBuffer(), f = new FormData(); f.append('file', new Blob([plaat], { type: 'image/png' }), 'plan.png');
    const map = (await js('GET', '/api/dungeons', null, dm)).find(m => m.id === d1), id = map.fileId || `${d1}_plan`; assert.ok((await fetch(`${U}/api/files/${id}`, { method: 'POST', headers: { Cookie: dm }, body: f })).ok);
    const bron = path.join(DIR, 'campaigns', 'grisburgh', 'dungeon-maps.json'), j = JSON.parse(fs.readFileSync(bron)); j.maps.find(m => m.id === d1).fileId = id; fs.writeFileSync(bron, JSON.stringify(j));
    const licht = async (soort, c) => { const b = Buffer.from(await (await vraag('GET', `/api/${soort}/${id}`, null, c)).arrayBuffer()), { data, info } = await sharp(b).resize(200, 100).removeAlpha().raw().toBuffer({ resolveWithObject: true }), op = (x) => data[(50 * info.width + x) * info.channels] > 128; return [op(50), op(150)]; };
    for (const s of ['files', 'thumb']) { assert.deepEqual(await licht(s, sp), [true, false], s); assert.deepEqual(await licht(s, dm), [true, true], s); }
    const rood = await sharp({ create: { width: 200, height: 100, channels: 3, background: '#000000' } }).png().toBuffer(), g = new FormData(); g.append('file', new Blob([rood], { type: 'image/png' }), 'p.png'); await fetch(`${U}/api/files/${id}`, { method: 'POST', headers: { Cookie: dm }, body: g }); assert.deepEqual(await licht('files', sp), [false, false], 'een nieuwe plaat vervangt ook de mistige');
  });
  it('telt per kaart de plekken die deze kijker ziet', async () => {
    const maps = await js('GET', '/api/map/maps', null, dm); if (!maps.length) { await vraag('POST', '/api/map/maps', { label: 'Stad', imageId: 'x' }, dm); } const m = (await js('GET', '/api/map/maps', null, dm))[0]; assert.ok(m, 'een kaart');
    const l = await js('POST', '/api/entities/locaties', { name: 'Molen', data: {} }, dm); await vraag('POST', '/api/map/pins', { locId: l.id, x: 10, y: 10, mapId: m.id }, dm); const n = async (c) => (await js('GET', '/api/map/maps', null, c)).find(x => x.id === m.id).plekken; assert.deepEqual([await n(dm), await n(sp)], [1, 0]); await zicht('visible', l, 'locaties'); assert.equal(await n(sp), 1);
  });
  it('laat een kamer meteen opengaan bij wie de kaart openheeft', () => {
    const s = lees('js', 'socket-client.js'); for (const e of ['dungeon:revealed', 'dungeon:updated', 'dungeon:access-granted']) { const h = s.indexOf(`'${e}'`) < 0 ? null : stuk(s, `'${e}'`, '\n  });'); if (h) assert.doesNotMatch(h, /kaart-mode-content/, e); }
    assert.match(stuk(s, "'dungeon:revealed'", '\n  });'), /_kaartVerversen/); assert.match(stuk(lees('js', 'app.js'), 'window._kaartVerversen = ', '\n};'), /_kaartFsType === 'dungeon'.*verversDungeon\(\)/);
  });
});
