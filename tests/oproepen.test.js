// **Casten geeft het voorwerp, met zijn einddatum erbij.**
//
// De haak is de bladzijde die openstaat in het spreukenboek: alleen daar weet
// de app wélke spreuk je cast (een bolletje hoort bij een *level*, niet bij een
// spreuk). Een cantrip gaat nooit langs een slot en heeft dus een eigen knop;
// beide gaan door dezelfde route.
//
// De vervalregel wordt bij het geven geschreven en niet later: een voorwerp
// zonder einddatum in de boedel is afval dat niemand meer kan opruimen.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-oproep-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url  = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: {} };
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

describe('Een spreuk die een voorwerp geeft', () => {
  let server, io, dm, speler, spelerCookie, gid;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;

    speler = (await req(server, 'POST', '/api/entities/personages',
      { name: 'Schaduwwever', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    for (const sp of [
      { index: 'shadow-blade', name: 'Shadow Blade', level: 2, duration: 'Concentration, up to 1 minute' },
      { index: 'magic-stone',  name: 'Magic Stone',  level: 0, duration: '1 Minute' },
      { index: 'fireball',     name: 'Fireball',     level: 3, duration: 'Instantaneous' },
      { index: 'goodberry',    name: 'Goodberry',    level: 1, duration: '24 hours' },
    ]) await req(server, 'POST', `/api/player-spells/${speler}`, sp, dm);

    // De kaartjes, zoals het script ze maakt.
    for (const [naam, data] of [
      ['Shadow Blade', { itemType: 'Weapon', damage: '2d8 psychic', uitSpreuk: 'shadow-blade',
                         nietVerkoopbaar: 'true', nietRuilbaar: 'true' }],
      ['Magic Stone',  { itemType: 'Weapon', uitSpreuk: 'magic-stone', gebruik: 'stapelbaar',
                         verbruikt: 'true', nietVerkoopbaar: 'true' }],
      ['Goodberry',    { itemType: 'Potion', healing: '1', uitSpreuk: 'goodberry',
                         gebruik: 'stapelbaar', verbruikt: 'true', nietVerkoopbaar: 'true' }],
      ['Soul Cage',    { itemType: 'Wondrous Item', uitSpreuk: 'soul-cage', maxCharges: '6',
                         nietVerkoopbaar: 'true', nietRuilbaar: 'true' }],
    ]) await req(server, 'POST', '/api/entities/voorwerpen', { name: naam, data }, dm);

    const groups = (await req(server, 'GET', '/api/groups', null, dm)).body.groups || [];
    gid = 'groep1';
    spelerCookie = (await req(server, 'POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: speler, password: groups.find(g => g.id === gid)?.password })).cookie;
  });

  after(async () => {
    io?.close?.();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    delete process.env.GRISBURGH_DATA_DIR;
  });

  // De stand staat in dm-state; er is geen leesroute voor en die hoeft er ook
  // niet te zijn — het is administratie van de DM.
  const groep = () => JSON.parse(fs.readFileSync(
    path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8')).groups[gid];
  const bezitVan = (itemId) => {
    const o = groep().itemOwners?.[itemId];
    return Array.isArray(o) ? o : (o ? [o] : []);
  };
  const kaartId = async (naam) => {
    const l = (await req(server, 'GET', '/api/entities/voorwerpen', null, dm)).body;
    return (l.entities || l).find(v => v.name === naam)?.id;
  };

  it('legt het voorwerp echt in de boedel van de speler', async () => {
    const id = await kaartId('Shadow Blade');
    assert.deepEqual(bezitVan(id), [], 'hij heeft het al voordat hij castte');
    const r = await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'shadow-blade' }, spelerCookie);
    assert.equal(r.status, 200);
    assert.equal(r.body.naam, 'Shadow Blade');
    assert.equal(r.body.itemId, id);
    const na = bezitVan(id);
    assert.equal(na.length, 1, 'het kaartje staat niet op zijn naam: ' + JSON.stringify(na));
    assert.equal(na[0].characterId, speler);
  });

  it('schrijft de duur mee, in rondes en met Concentration', async () => {
    const dmState = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
    const g = dmState.groups[gid];
    const vervalt = g.itemVervalt?.[speler] || {};
    const regels = Object.values(vervalt);
    assert.ok(regels.length >= 1, 'er is geen vervalregel geschreven');
    const blade = regels.find(x => x.uitSpreuk === 'shadow-blade');
    assert.ok(blade, 'de vervalregel van Shadow Blade mist');
    assert.equal(blade.rondes, 10, 'een minuut is tien rondes');
    assert.equal(blade.concentratie, true);
    assert.equal(blade.tot, 'rondes');
    assert.equal(typeof blade.rustStand, 'number', 'zonder de ruststand is er buiten een gevecht geen peil');
  });

  it('geeft een stapel het aantal uit de bron', async () => {
    await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'goodberry' }, spelerCookie);
    const dmState = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
    const g = dmState.groups[gid];
    const bes = Object.entries(g.itemOwners || {}).find(([, v]) =>
      Array.isArray(v) && v.some(o => o.characterId === speler && o.qty === 10));
    assert.ok(bes, 'tien bessen worden niet als tien geteld: ' + JSON.stringify(g.itemOwners));
  });

  it('zet de charges vol in plaats van op nul', async () => {
    await req(server, 'POST', `/api/player-spells/${speler}`,
      { index: 'soul-cage', name: 'Soul Cage', level: 6, duration: '8 Hours' }, dm);
    await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'soul-cage' }, spelerCookie);
    const dmState = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
    const ch = dmState.groups[gid].itemCharges?.[speler] || {};
    assert.ok(Object.values(ch).includes(6), 'zes keer te gebruiken, dus zes charges: ' + JSON.stringify(ch));
  });

  // Het gat dat alleen een meting op productie liet zien: het voorwerp belandde
  // netjes in `itemOwners`, maar de boedel toont alleen kaartjes die de party
  // mág zien — dus had je iets onzichtbaars.
  it('maakt het kaartje zichtbaar voor de party die het oproept', async () => {
    // Magic Stone, want die is in dit bestand nog niet opgeroepen — een
    // kaartje dat al zichtbaar staat toetst niets.
    const id = await kaartId('Magic Stone');
    assert.notEqual(groep().visibility?.[id], 'visible', 'het kaartje stond al zichtbaar');
    const r = await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'magic-stone' }, spelerCookie);
    assert.equal(r.status, 200);
    assert.equal(r.body.zichtbaarGemaakt, true, 'het antwoord meldt niet dat het kaartje openging');
    assert.equal(groep().visibility?.[id], 'visible',
      'het kaartje blijft verborgen — dan ligt het in je boedel zonder dat je het ziet');
  });

  // De vlag betekent "ik heb het net opengezet". Een tweede keer oproepen zet
  // niets open, dus dan hoort hij te zwijgen — anders meldt de client een
  // onthulling die niet gebeurde en gaat er een entity:updated uit voor niets.
  it('meldt de tweede keer niets, want er ging niets open', async () => {
    const r = await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'magic-stone' }, spelerCookie);
    assert.equal(r.status, 200);
    assert.equal(r.body.zichtbaarGemaakt, false,
      'het antwoord beweert dat het kaartje openging terwijl het al open stond');
  });

  // En het staat dan ook echt in de lijst die de speler ophaalt: dat is de
  // lijst waar de boedel op filtert.
  it('levert het kaartje daarna in de lijst van de speler', async () => {
    const id = await kaartId('Magic Stone');
    const l = (await req(server, 'GET', '/api/entities/voorwerpen', null, spelerCookie)).body;
    const lijst = l.entities || l;
    assert.ok(lijst.some(v => v.id === id),
      'de speler krijgt het kaartje niet in zijn lijst, dus zijn boedel laat het weg');
  });

  it('weigert een spreuk die niets oproept', async () => {
    const r = await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'fireball' }, spelerCookie);
    assert.equal(r.status, 409);
    assert.match(r.body.error, /geen voorwerp/);
  });

  it('zegt het apart als er nog geen kaartje is', async () => {
    await req(server, 'POST', `/api/player-spells/${speler}`,
      { index: 'flame-blade', name: 'Flame Blade', level: 2, duration: '10 minutes' }, dm);
    const r = await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'flame-blade' }, spelerCookie);
    assert.equal(r.status, 409);
    assert.equal(r.body.geenKaartje, true,
      'zonder die vlag kan de client het verschil niet zien tussen "mag niet" en "de DM moet nog iets doen"');
  });

  it('laat niemand voor een ander oproepen', async () => {
    const ander = (await req(server, 'POST', '/api/entities/personages',
      { name: 'Iemand anders', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
    const r = await req(server, 'POST', `/api/characters/${ander}/oproepen`, { spellIndex: 'shadow-blade' }, spelerCookie);
    assert.equal(r.status, 403);
  });

  it('weigert een spreuk die niet in het boek staat', async () => {
    const r = await req(server, 'POST', `/api/characters/${speler}/oproepen`, { spellIndex: 'bigby-s-hand' }, spelerCookie);
    assert.equal(r.status, 404);
  });

  // ── Het spreukenboek moet het weten ─────────────────────────────────────
  it('stuurt bij het spreukenboek mee wat de spreuk geeft en hoe lang', async () => {
    const r = await req(server, 'GET', `/api/player-spells/${speler}`, null, spelerCookie);
    assert.equal(r.status, 200);
    const blade = r.body.find(s => s.index === 'shadow-blade');
    assert.ok(blade._voorwerp, 'zonder _voorwerp weet het boek niet dat er iets te geven is');
    assert.equal(blade._voorwerp.naam, 'Shadow Blade');
    assert.equal(blade._duur.rondes, 10);
    const bal = r.body.find(s => s.index === 'fireball');
    assert.ok(!bal._voorwerp, 'Fireball geeft geen voorwerp');
    assert.ok(bal._duur, 'de duur gaat bij élke spreuk mee');
  });

  // ── De opruimplicht ─────────────────────────────────────────────────────
  it('laat geen einddatum achter als het kaartje verdwijnt', async () => {
    const lijst = (await req(server, 'GET', '/api/entities/voorwerpen', null, dm)).body;
    const kaart = (lijst.entities || lijst).find(v => v.name === 'Shadow Blade');
    await req(server, 'DELETE', `/api/entities/voorwerpen/${kaart.id}`, null, dm);
    const dmState = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
    const perChar = dmState.groups[gid].itemVervalt?.[speler] || {};
    assert.ok(!(kaart.id in perChar),
      'de einddatum blijft liggen voor een kaartje dat niet meer bestaat');
  });
});
