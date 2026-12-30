const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http'), os = require('os'), path = require('path'), fs = require('fs');

// ════════════════════════════════════════════════════════════════════════════
//  SPELLCASTING PER CLASS EN SUBCLASS
// ════════════════════════════════════════════════════════════════════════════
// Negen namen in de code bepaalden wie slots had. Een eigen class kreeg niets, een
// subclass kwam nergens voor, en het blad telde anders dan de level-up.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-cast-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const SC = require('../lib/spellcasting');
const maxen = (s) => Object.fromEntries(Object.entries(s).map(([n, x]) => [n, x.max]));
const bron = (klasse, level, sub = '') => ({ cast: SC.voor({}, klasse, sub), level });

describe('De regels van spellcasting', () => {
  it('zegt hetzelfde als de tabellen die de app meebrengt', () => {
    const t = require('../bronnen/srd-spreukentellers.json'), kt = require('../bronnen/klassetabel.json').klassen;
    let geteld = 0;
    for (const [k, c] of Object.entries(SC.KLASSEN)) for (const l of SC.LEVELS) {
      if (t[k]) { assert.deepEqual([c.cantrips[l], c.voorbereid[l]], [t[k][l].cantrips, t[k][l].voorbereid], `${k} ${l}`); geteld++; }
      const g = kt[k].groepen.find(x => /slots per/i.test(x.titel || ''));
      if (g) { assert.deepEqual(c.slots[l], g.rijen[l].map(n => parseInt(n) || 0).filter(Boolean), `${k} ${l} slots`); geteld++; }
    }
    assert.ok(geteld > 250, `er is echt vergeleken (${geteld})`);
  });
  it('geeft een Eldritch Knight slots vanaf level 3, en een gewone Fighter nooit', () => {
    assert.equal(SC.voor({}, 'Fighter'), null);
    assert.deepEqual(maxen(SC.slots([bron('Fighter', 2, 'Eldritch Knight')])), {});
    assert.deepEqual(maxen(SC.slots([bron('Fighter', 7, 'Eldritch Knight')])), { 1: 4, 2: 2 });
    assert.deepEqual(SC.voor({}, 'Fighter', 'Eldritch Knight').lijst, ['Wizard']);
  });
  it('geeft een Arcane Archer één cantrip en geen slots', () => {
    const c = SC.voor({}, 'Fighter', 'Arcane Archer');
    assert.deepEqual([SC.op(c, 2).cantrips, SC.op(c, 3).cantrips, SC.op(c, 20).voorbereid], [0, 1, 0]);
    assert.deepEqual(SC.slots([{ cast: c, level: 20 }]), {});
  });
  it('telt twee casters samen op, en laat Pact Magic ernaast staan', () => {
    assert.deepEqual(maxen(SC.slots([bron('Cleric', 3), bron('Wizard', 2)])), { 1: 4, 2: 3, 3: 2 });
    // Een Paladin 3 / Fighter 2 cast maar uit één class: zijn eigen tabel telt.
    assert.deepEqual(maxen(SC.slots([bron('Paladin', 3)])), { 1: 3 });
    // 5 Wizard + 3 Eldritch Knight = caster level 6
    assert.deepEqual(maxen(SC.slots([bron('Wizard', 5), bron('Fighter', 3, 'Eldritch Knight')])), { 1: 4, 2: 3, 3: 3 });
    assert.deepEqual(SC.slots([bron('Wizard', 3), bron('Warlock', 3)]), { 1: { max: 4, kort: 0 }, 2: { max: 4, kort: 2 } });
  });
  it('snoeit wat er binnenkomt', () => {
    const c = SC.schoon({ soort: 'onzin', ability: 'luck', rust: 'x', lijst: ['Wizard', 'Wizard', ''], vanaf: 99, slots: { 3: [2, 44, 0, 0] }, cantrips: { 1: -4, 2: 900 }, stiekem: '<b>' });
    assert.deepEqual([c.soort, c.ability, c.rust, c.lijst, c.vanaf, c.slots[3], c.cantrips[1], c.cantrips[2], c.stiekem], ['eigen', 'int', 'lang', ['Wizard'], 20, [2, 9], 0, 20, undefined]);
  });
  it('kent een eigen class van vóór dit tabblad aan zijn Core Traits', () => {
    const c = SC.voor({ classes: { Runenmeester: { basis: { castAbility: 'wis', aard: 'half' } } } }, 'runenmeester');
    assert.deepEqual([c.ability, c.soort, c.lijst], ['wis', 'half', ['Runenmeester']]);
  });
});

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const json = body ? JSON.stringify(body) : null;
    const r = http.request({ method, port: server.address().port, path: p, headers: { ...(json ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(json) } : {}), ...(cookie ? { Cookie: cookie } : {}) } }, (res) => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => { let b; try { b = JSON.parse(d); } catch { b = d; } resolve({ status: res.statusCode, body: b, cookie: res.headers['set-cookie']?.[0].split(';')[0] || cookie }); });
    });
    r.on('error', reject); if (json) r.write(json); r.end();
  });
}

describe('Spellcasting instellen en gebruiken', () => {
  let server, io, dm, wie;
  const map = path.join(DATA_DIR, 'campaigns', 'grisburgh');
  const lees = (f) => JSON.parse(fs.readFileSync(path.join(map, f), 'utf8'));
  const houder = (body) => req(server, 'PUT', '/api/progression/houder', body, dm);
  const blad = async (profiel) => { await req(server, 'PATCH', `/api/player-profile/${wie}`, { multiclass: 'false', multiKlasse: '', multiSubclass: '', subclass: '', klasseLevel: '', ...profiel }, dm); };
  const slots = async () => (await req(server, 'GET', `/api/player-spellslots/${wie}`, null, dm)).body;
  const casting = async () => (await req(server, 'GET', `/api/player-casting/${wie}`, null, dm)).body.bronnen;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server'); server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const gid = (await req(server, 'GET', '/api/groups', null, dm)).body.groups?.[0]?.id || 'groep1';
    wie = (await req(server, 'POST', '/api/entities/personages', { name: 'Proefcaster', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    assert.ok(wie && dm);
  });
  after(async () => { await io.close(); await new Promise(r => server.close(r)); fs.rmSync(DATA_DIR, { recursive: true, force: true }); });

  it('laat een eigen class casten met een eigen tabel', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'class', naam: 'Runenmeester' }, dm);
    const c = SC.schoon({ soort: 'half', ability: 'wis', lijst: ['Runenmeester', 'Druid'], rust: 'kort', cantrips: { 1: 1, 2: 1, 3: 2 }, voorbereid: { 3: 5 }, slots: { 3: [6, 1] } });
    assert.equal((await houder({ soort: 'class', naam: 'Runenmeester', spellcasting: c })).status, 200);
    await blad({ klasse: 'Runenmeester', level: '3', wis: '16' });
    assert.deepEqual(maxen(await slots()), { 1: 6, 2: 1 });
    const [b] = await casting();
    assert.deepEqual([b.ability, b.mod, b.dc, b.atk, b.cantrips, b.voorbereid, b.lijst], ['wis', 3, 13, 5, 2, 5, ['Runenmeester', 'Druid']]);
  });
  it('geeft zijn slots terug na een Short Rest als dat zo is ingesteld', async () => {
    // De tabel geeft er één van level 2; drie extra zijn met de hand gezet en komen ook terug.
    await req(server, 'PUT', `/api/player-spellslots/${wie}`, { 1: { max: 6, used: 5 }, 2: { max: 4, used: 4, handmatig: true } }, dm);
    let s = await slots(); assert.deepEqual([s[1].used, s[2].used], [5, 4]);
    await req(server, 'POST', '/api/party/short-rest', { locatie: 'veld' }, dm);
    s = await slots(); assert.deepEqual([s[1].used, s[2].used], [0, 0]);
  });
  it('laat de slots van een Wizard met rust bij een Short Rest, ook als hij ook Warlock is', async () => {
    await blad({ klasse: 'Wizard', klasseLevel: '3', level: '6', multiclass: 'true', multiKlasse: 'Warlock', multiKlasseLevel: '3' });
    assert.deepEqual(maxen(await slots()), { 1: 4, 2: 4 });
    await req(server, 'PUT', `/api/player-spellslots/${wie}`, { 1: { max: 4, used: 4 }, 2: { max: 4, used: 3 } }, dm);
    await req(server, 'POST', '/api/party/short-rest', { locatie: 'veld' }, dm);
    const s = await slots();
    assert.deepEqual([s[1].used, s[2].used], [4, 1], 'alleen de twee van Pact Magic komen terug');
  });
  it('geeft een subclass magie zonder zijn class te veranderen', async () => {
    await req(server, 'POST', '/api/progression/houder', { soort: 'subclass', naam: 'Order of Ink', bron: 'Fighter' }, dm);
    await houder({ soort: 'subclass', naam: 'Order of Ink', bron: 'Fighter', spellcasting: SC.schoon({ ...SC.standaard('Warlock'), vanaf: 3, lijst: ['Bard'] }) });
    await blad({ klasse: 'Fighter', level: '5', subclass: 'Order of Ink' });
    assert.deepEqual(maxen(await slots()), { 3: 2 });
    assert.equal((await casting())[0].sub, 'Order of Ink');
    await blad({ klasse: 'Fighter', level: '5', subclass: 'Champion' });
    assert.deepEqual([await slots(), await casting()], [{}, []]);
  });
  it('kent de Eldritch Knight zonder dat de DM iets doet, ook bij de level-up', async () => {
    await blad({ klasse: 'Fighter', level: '6', subclass: 'Eldritch Knight' });
    assert.deepEqual(maxen(await slots()), { 1: 3 });
    const groeit = (await req(server, 'GET', `/api/characters/${wie}/level-up`, null, dm)).body.klassen[0].groeit.join('|');
    assert.match(groeit, /eerste spell slot van niveau 2/);
    assert.match(groeit, /1 spreuk meer voorbereid \(5 in totaal\)/);
    assert.match(groeit, /één cantrip en één voorbereide spell omwisselen/);
  });
  it('bewaart alleen wat afwijkt van het boek', async () => {
    const sc = () => lees('progression.json').classes.Wizard.spellcasting;
    await houder({ soort: 'class', naam: 'Wizard', spellcasting: SC.standaard('Wizard') });
    assert.equal(sc(), undefined);
    await houder({ soort: 'class', naam: 'Wizard', spellcasting: { ...SC.standaard('Wizard'), ability: 'cha' } });
    assert.equal(sc().ability, 'cha');
    await houder({ soort: 'class', naam: 'Wizard', desc: 'Iets anders' });
    assert.equal(sc().ability, 'cha', 'een andere bewerking laat hem staan');
    await houder({ soort: 'class', naam: 'Wizard', spellcasting: { geen: true } });
    await blad({ klasse: 'Wizard', level: '5' });
    assert.deepEqual(await slots(), {});
    await houder({ soort: 'class', naam: 'Wizard', spellcasting: SC.standaard('Wizard') });
    assert.equal(sc(), undefined, 'terug naar het boek ruimt op');
    await houder({ soort: 'class', naam: 'Barbarian', spellcasting: { geen: true } });
    await houder({ soort: 'subclass', naam: 'Champion', bron: 'Fighter', spellcasting: { geen: true } });
    assert.equal(lees('progression.json').classes.Barbarian.spellcasting, undefined);
    assert.equal(lees('progression.json').classes.Fighter.subclasses.Champion.spellcasting, undefined);
  });
  it('neemt de spell list mee als de class een andere naam krijgt', async () => {
    await req(server, 'POST', '/api/progression/houder/hernoemen', { soort: 'class', naam: 'Runenmeester', nieuweNaam: 'Runensnijder' }, dm);
    assert.deepEqual(lees('progression.json').classes.Runensnijder.spellcasting.lijst, ['Runensnijder', 'Druid']);
  });
  it('zegt na een Long Rest wat er te wisselen valt', async () => {
    await blad({ klasse: 'Wizard', level: '5' });
    let rust = null; const naar = io.to.bind(io);
    io.to = (k) => { const o = naar(k), stuur = o.emit.bind(o); o.emit = (e, d) => { if (e === 'party:rest') rust = d; return stuur(e, d); }; return o; };
    await req(server, 'POST', '/api/party/long-rest', { locatie: 'veld' }, dm); io.to = naar;
    assert.deepEqual(rust.perPlayer[wie].wisselen, ['je voorbereide spells', 'één cantrip']);
  });
  it('zet slots en DC ook op het papieren blad', async () => {
    await blad({ klasse: 'Fighter', level: '7', subclass: 'Eldritch Knight', int: '16' });
    const html = String((await req(server, 'GET', `/api/characters/${wie}/sheet`, null, dm)).body);
    assert.match(html, /Spell Slots/);
    assert.match(html, /Save DC<\/span><b>14</);
  });
  it('laat een bezoeker en een ander er niet bij', async () => {
    assert.equal((await req(server, 'GET', '/api/spellcasting', null, null)).status, 401);
    assert.equal((await req(server, 'GET', `/api/player-casting/${wie}`, null, null)).status, 403);
  });
});

describe('Het tabblad Spellcasting', () => {
  let UI, data;
  before(async () => {
    global.window = { icon: (n) => `<svg data-i="${n}"></svg>` };
    const tmp = path.join(os.tmpdir(), `sc-${process.pid}-${Date.now()}.mjs`);
    fs.copyFileSync(path.join(__dirname, '../public/js/spellcasting.js'), tmp);
    UI = await import(tmp); fs.rmSync(tmp);
    data = { nu: { Fighter: null, Bard: SC.standaard('Bard'), 'Fighter|Eldritch Knight': SC.standaard('Fighter', 'Eldritch Knight') }, eigen: [], standaard: { Bard: SC.standaard('Bard') }, patronen: SC.PATRONEN, begin: SC.BEGIN, lijsten: ['Bard', 'Wizard'] };
  });
  it('stuurt niets mee zolang je niets verandert', () => {
    assert.equal(UI.uitvoer(UI.begin(data, 'Bard')), undefined);
    assert.equal(UI.uitvoer(null), undefined);
  });
  it('laat een subclass zijn class volgen, en anders zelf casten', () => {
    const S = UI.begin(data, 'Bard', 'College of Dust');
    assert.equal(S.modus, 'volgt');
    UI.kies(S, 'pact', data); assert.equal(UI.uitvoer(S).rust, 'kort'); assert.equal(UI.uitvoer(S).ability, 'cha');
    UI.kies(S, 'volgt', data); assert.equal(UI.uitvoer(S), null);
    UI.kies(S, 'geen', data); assert.deepEqual(UI.uitvoer(S), { geen: true });
    const F = UI.kies(UI.begin(data, 'Fighter', 'Arcane Smid', 3), 'derde', data);
    assert.deepEqual([F.c.vanaf, F.c.lijst, F.c.slots[7]], [3, ['Wizard'], [4, 2]]);
  });
  it('trekt een getal door tot het volgende getal, en verandert de tabel van de app niet', () => {
    const S = UI.begin(data, 'Bard'), voor = JSON.stringify(SC.PATRONEN);
    assert.deepEqual(UI.zetCel(S, 'cantrips', 4, '5'), { levels: [4, 5, 6, 7, 8, 9], waarde: 5 });
    assert.deepEqual([S.c.cantrips[3], S.c.cantrips[9], S.c.cantrips[10]], [2, 5, 4]);
    assert.deepEqual(UI.zetCel(S, 's1', 1, '3').levels, [1]);
    assert.deepEqual([data.nu.Bard.cantrips[4], data.nu.Bard.slots[1]], [3, [2]], 'annuleren laat alles zoals het was');
    UI.kies(S, 'half', data); UI.zetCel(S, 's9', 20, '1');
    assert.deepEqual(S.c.slots[20], [4, 3, 3, 3, 2, 0, 0, 0, 1]);
    assert.equal(JSON.stringify(SC.PATRONEN), voor);
    assert.deepEqual(SC.schoon(UI.uitvoer(S)).slots[20], [4, 3, 3, 3, 2, 0, 0, 0, 1], 'de server neemt hem zo aan');
  });
  it('tekent een vakje per level, en pas vanaf het level waarop het begint', () => {
    const S = UI.begin(data, 'Fighter', 'Eldritch Knight'), h = UI.editorHtml(S, data);
    assert.equal((h.match(/data-cel="cantrips:/g) || []).length, 18);
    assert.ok(!h.includes('data-cel="s1:2"') && h.includes('data-cel="s1:3"'));
    assert.match(UI.leesHtml(S.c, data.patronen), /Third-Caster, vanaf level 3/);
  });
  it('zegt een speler wat hij mag wisselen', () => {
    const b = { klasse: 'Fighter', sub: 'Eldritch Knight', ability: 'int', lijst: ['Wizard'], cantrips: 2, voorbereid: 5, slots: true, rust: 'lang', wisselCantrip: 'level', wisselSpell: 'level', dc: 13, atk: 5 };
    assert.equal(UI.wisselZin(b), 'Bij elk Fighter-level mag je één cantrip en één voorbereide spell wisselen.');
    assert.equal(UI.wisselZin({ ...b, wisselCantrip: 'lang', wisselSpell: 'lang' }), 'Na een Long Rest mag je één cantrip en al je voorbereide spells wisselen.');
    const h = UI.bronnenHtml([b], { cantrips: 3, voorbereid: 4 });
    assert.match(h, /is-over"><b>3 \/ 2/); assert.match(h, /<b>4 \/ 5/);
    assert.equal(UI.bronnenHtml([]), '');
  });
});
