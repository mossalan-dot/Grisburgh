const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// Loot-events: de bibliotheek van vondsten die een lootfase vult. De DC is een
// aantekening (geen mechaniek), meerdere vondsten mogen samen één verdeling
// worden, en toeval wordt pas bij het onthullen gerold.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-loot-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url  = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname, headers: {} };
    if (body) {
      const json = JSON.stringify(body);
      opts.headers['Content-Type']   = 'application/json';
      opts.headers['Content-Length'] = Buffer.byteLength(json);
    }
    if (cookie) opts.headers['Cookie'] = cookie;
    const r = http.request(opts, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        let parsed; try { parsed = JSON.parse(data); } catch { parsed = data; }
        resolve({ status: res.statusCode, body: parsed, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

describe('Loot-events', () => {
  let server, io, dm, speler;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    speler = (await req(server, 'POST', '/api/entities/personages',
      { name: 'Vinder', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    // Twee voorwerpkaartjes om willekeurig uit te kunnen kiezen.
    for (const naam of ['Roestige dolk', 'Gedeukte helm']) {
      await req(server, 'POST', '/api/entities/voorwerpen', { name: naam, data: { rariteit: 'Common' } }, dm);
    }
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  const maak = (body) => req(server, 'POST', '/api/loot/events', body, dm);

  it('maakt een vondst met een DC als aantekening', async () => {
    const r = await maak({ naam: 'Geldzak in de haard', dc: 12, vaardigheid: 'Investigation', goud: { fl: 8 } });
    assert.equal(r.status, 201);
    assert.equal(r.body.dc, 12);
    assert.equal(r.body.onthuld, false);
  });

  it('bundelt meerdere vondsten tot één verdeling en houdt de herkomst vast', async () => {
    const a = (await maak({ naam: 'Haard', goud: { fl: 5 }, items: [{ naam: 'Zegelring' }] })).body;
    const b = (await maak({ naam: 'Plavuizen', goud: { fl: 3 }, items: [{ naam: 'Longsword' }] })).body;
    const r = await req(server, 'POST', '/api/loot/verdeling', { eventIds: [a.id, b.id] }, dm);
    assert.equal(r.status, 200);
    assert.equal(r.body.goud.fl, 8, 'de munten van beide vondsten worden opgeteld');
    const namen = r.body.items.map(i => `${i.bron}/${i.naam}`).sort();
    assert.deepEqual(namen, ['Haard/Zegelring', 'Plavuizen/Longsword'],
      'elk item houdt de naam van de vondst waar het uit komt');
    assert.equal(r.body.actief, false, 'de verdeling staat nog niet open: de DM stelt eerst bij');
  });

  it('rolt het toeval pas bij het onthullen', async () => {
    // 50 centelingen = 5 knakers; het bereik is hier één vaste waarde.
    const ev = (await maak({ naam: 'Losse munten', goudRandom: { vanCl: 50, totCl: 50 } })).body;
    assert.equal(ev.goud.kn, 0, 'in de vondst zelf staat nog geen bedrag');
    const r = await req(server, 'POST', '/api/loot/verdeling', { eventIds: [ev.id] }, dm);
    assert.equal(r.body.goud.kn, 5, 'bij het onthullen wordt er gerold');
  });

  it('telt munten op in centelingen en rekent netjes terug', async () => {
    // 8 knakers + 5 knakers is niet 13 knakers maar 1 florinde en 3 knakers.
    const a = (await maak({ naam: 'Beurs A', goud: { kn: 8 } })).body;
    const b = (await maak({ naam: 'Beurs B', goud: { kn: 5 } })).body;
    const r = await req(server, 'POST', '/api/loot/verdeling', { eventIds: [a.id, b.id] }, dm);
    assert.deepEqual({ fl: r.body.goud.fl, kn: r.body.goud.kn, cl: r.body.goud.cl }, { fl: 1, kn: 3, cl: 0 });
  });

  it('kiest een willekeurig voorwerp van de gevraagde rarity', async () => {
    const ev = (await maak({ naam: 'Onbekende buit', items: [{ willekeurig: true, rariteit: 'Common' }] })).body;
    const r  = await req(server, 'POST', '/api/loot/verdeling', { eventIds: [ev.id] }, dm);
    const it = r.body.items[0];
    assert.ok(['Roestige dolk', 'Gedeukte helm'].includes(it.naam), `kreeg ${it.naam}`);
    assert.ok(it.entityId, 'het gekozen voorwerp is gekoppeld aan zijn kaartje');
  });

  it('kopieert een sjabloon los van het origineel', async () => {
    const sj = (await maak({ naam: 'Standaardkist', sjabloon: true, items: [{ naam: 'Fakkel' }] })).body;
    const kp = (await req(server, 'POST', `/api/loot/events/${sj.id}/kopie`, { naam: 'Kist in K3' }, dm)).body;
    assert.notEqual(kp.id, sj.id);
    assert.equal(kp.sjabloon, false, 'een kopie is een gewone vondst');
    await req(server, 'PUT', `/api/loot/events/${sj.id}`, { items: [{ naam: 'Aangepast' }] }, dm);
    const na = (await req(server, 'GET', '/api/loot/events', null, dm)).body.events.find(e => e.id === kp.id);
    assert.equal(na.items[0].naam, 'Fakkel', 'het sjabloon aanpassen verandert niets aan wat al ergens ligt');
  });

  it('speelt het generieke onthullingsgeluid uit de geluidenbibliotheek', async () => {
    // Het geluid hoort bij het moment, niet bij een vondst: één instelling voor
    // de hele campagne (Geluiden-tab), niet per kist.
    await req(server, 'PUT', '/api/sounds', { momenten: { lootReveal: 'snd_kist' } }, dm);
    const g = await req(server, 'GET', '/api/sounds', null, dm);
    assert.equal(g.body.momenten.lootReveal, 'snd_kist');
    const ev = (await maak({ naam: 'Kist', goud: { fl: 1 } })).body;
    await req(server, 'POST', '/api/loot/verdeling', { eventIds: [ev.id] }, dm);
    const r = await req(server, 'POST', '/api/combat/loot/reveal', {}, dm);
    assert.equal(r.status, 200, 'onthullen aan de spelers hoort gewoon te lukken');
  });

  it('weigert een onbekende momentsleutel', async () => {
    await req(server, 'PUT', '/api/sounds', { momenten: { zomaarWat: 'snd_x' } }, dm);
    const g = await req(server, 'GET', '/api/sounds', null, dm);
    assert.equal(g.body.momenten.zomaarWat, undefined, 'alleen bekende momenten worden bewaard');
  });

  it('koppelt een vondst aan een kamer en laat hem los zonder te verdwijnen', async () => {
    const ev = (await maak({ naam: 'Kist in de hoek', dungeonId: 'dng_1', roomId: 'r_3' })).body;
    assert.equal(ev.roomId, 'r_3');
    // Loskoppelen is geen weggooien: de vondst blijft in de bibliotheek staan,
    // zodat je 'm ergens anders kunt neerleggen.
    await req(server, 'PUT', `/api/loot/events/${ev.id}`, { dungeonId: null, roomId: null }, dm);
    const na = (await req(server, 'GET', '/api/loot/events', null, dm)).body.events.find(e => e.id === ev.id);
    assert.ok(na, 'de vondst bestaat nog');
    assert.equal(na.roomId, null);
  });

  it('levert bij een mimic geen buit maar een gevecht', async () => {
    const enc = (await req(server, 'POST', '/api/encounters', { name: 'Mimic!', monsters: [] }, dm)).body;
    const ev  = (await maak({ naam: 'Kist met tanden', mimicEncounterId: enc.id, goud: { fl: 99 } })).body;
    const r   = await req(server, 'POST', '/api/loot/verdeling', { eventIds: [ev.id] }, dm);
    assert.ok(r.body.mimic, 'de verdeling hoort een mimic terug te geven');
    assert.equal(r.body.mimic.encounterId, enc.id);
    assert.equal(r.body.items, undefined, 'er valt niets te claimen aan een mimic');
  });

  it('houdt de vondstenbibliotheek weg bij spelers', async () => {
    const spelerCookie = (await req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: speler })).cookie;
    const r = await req(server, 'GET', '/api/loot/events', null, spelerCookie);
    assert.equal(r.status, 403, 'een speler hoort niet te zien wat er nog te vinden valt');
  });

  it('laat een speler pas zien wat erin zit als de kist er staat, en geeft iedereen één worp', async () => {
    const ander = (await req(server, 'POST', '/api/entities/personages', { name: 'Tweede', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    const als = async (id) => (await req(server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id })).cookie;
    const een = await als(speler), twee = await als(ander), kijk = async (c) => (await req(server, 'GET', '/api/combat/loot', null, c)).body;
    const ev = (await maak({ naam: 'Kist', goud: { fl: 4 }, items: [{ naam: 'Dolk' }, { naam: 'Touw' }] })).body;
    await req(server, 'POST', '/api/loot/verdeling', { eventIds: [ev.id] }, dm);
    assert.ok(!JSON.stringify(await kijk(een)).includes('Dolk'), 'de inhoud lekt voordat de kist er staat');
    await req(server, 'POST', '/api/combat/loot/reveal', {}, dm);
    const d = await kijk(een); assert.equal(d.open, false); assert.deepEqual(d.wie.map(w => w.naam).sort(), ['Tweede', 'Vinder']);
    assert.equal((await req(server, 'POST', '/api/combat/loot/open', {}, een)).status, 403);
    await req(server, 'POST', '/api/combat/loot/open', {}, dm); assert.equal((await kijk(twee)).open, true, 'na herladen is de kist weer dicht');
    for (const c of [een, twee]) await req(server, 'POST', '/api/combat/loot/claim', { itemId: d.items[0].id }, c);
    assert.deepEqual((await kijk(dm)).items[0].claimers.map(w => w.naam).sort(), ['Tweede', 'Vinder'], 'de DM ziet nummers in plaats van namen');
    await req(server, 'POST', '/api/combat/loot/verdeeld', {}, dm);
    const na = await kijk(dm), dolk = na.items[0], hoog = Math.max(...Object.values(dolk.worpen));
    assert.equal(Object.keys(dolk.worpen).length, 2); assert.equal(dolk.worpen[dolk.winnaar.id], hoog, 'de winnaar gooide niet het hoogst'); assert.equal(dolk.winnaar.naam.length > 0, true);
    assert.equal(na.items[1].status, 'overgeslagen'); assert.equal((await kijk(een)).verdeeld, true);
  });
});
