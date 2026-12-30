const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// ════════════════════════════════════════════════════════════════════════════
//  EEN PERSONAGE MAKEN
// ════════════════════════════════════════════════════════════════════════════
// Een speler mocht zijn blad al bijwerken maar het kaartje niet aanmaken, dus
// stond een nieuwe speler niet in de inloglijst en kwam hij nergens binnen.
// Nu maakt hij een **concept** met het partywachtwoord, en de DM gunt het.
//
// Het concept is bewust géén kaartje: pas bij het gunnen ontstaan de entity,
// het profiel en de HP. Daar gaan de meeste asserts hieronder over.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-pers-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        let parsed; try { parsed = JSON.parse(d); } catch { parsed = d; }
        resolve({ status: res.statusCode, body: parsed, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject); if (body) r.write(JSON.stringify(body)); r.end();
  });
}

// Een bestand meesturen zoals de wizard dat doet: multipart, met een naam erbij.
function upload(server, p, cookie, { velden = {}, naam, type, inhoud }) {
  const grens = '----pm' + Math.random().toString(36).slice(2);
  const delen = Object.entries(velden).map(([k, v]) =>
    Buffer.from(`--${grens}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  const kop = Buffer.from(`--${grens}\r\nContent-Disposition: form-data; name="file"; filename="${naam}"\r\nContent-Type: ${type}\r\n\r\n`);
  const payload = Buffer.concat([...delen, kop, inhoud, Buffer.from(`\r\n--${grens}--\r\n`)]);
  return new Promise((resolve, reject) => {
    const url = new URL(p, `http://localhost:${server.address().port}`);
    const r = http.request({ method: 'POST', hostname: url.hostname, port: url.port, path: url.pathname + url.search,
      headers: { 'Content-Type': `multipart/form-data; boundary=${grens}`, 'Content-Length': payload.length, Cookie: cookie } },
      (res) => { let d = ''; res.on('data', c => d += c); res.on('end', () => {
        let body; try { body = JSON.parse(d); } catch { body = d; } resolve({ status: res.statusCode, body }); }); });
    r.on('error', reject); r.write(payload); r.end();
  });
}

describe('Een personage maken', () => {
  let server, io, dm, groepId;
  const dmState = () => JSON.parse(fs.readFileSync(
    path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
  const entities = () => JSON.parse(fs.readFileSync(
    path.join(DATA_DIR, 'campaigns', 'grisburgh', 'entities.json'), 'utf8'));

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    assert.ok(dm);
    const groepen = await req(server, 'GET', '/api/groups', null, dm);
    groepId = (groepen.body.groups || groepen.body)[0].id;
    await req(server, 'PUT', `/api/groups/${groepId}/password`, { password: 'rinkeldekink' }, dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('weigert een concept zonder het partywachtwoord', async () => {
    const r = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'raden-maar' });
    assert.equal(r.status, 401);
  });

  it('loopt van wachtwoord tot kaartje', async () => {
    // ── de speler ──────────────────────────────────────────────────────────
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Brigitta Veenstra' });
    assert.equal(start.status, 200, JSON.stringify(start.body));
    const speler = start.cookie;
    const id = start.body.concept.id;
    assert.equal(start.body.concept.groep, groepId, 'hij hoort bij de party van het wachtwoord');
    assert.ok(start.body.bronnen.klassen.length >= 12, 'de wizard krijgt de classes mee');
    assert.ok(start.body.bronnen.backgrounds.length >= 10, 'en de backgrounds');

    // Het is nog géén kaartje — dat is de hele opzet.
    assert.equal((entities().personages || []).some(e => e.name === 'Brigitta Veenstra'), false);

    const gevuld = await req(server, 'PATCH', `/api/personage-concept/${id}`, {
      species: 'Dwarf', klasse: 'Cleric', background: 'Acolyte', level: 1, methode: 'array',
      scores: { str: 13, dex: 12, con: 14, int: 10, wis: 15, cha: 8 },
      bgBonus: { wis: 2, con: 1 },
      skills: ['Medicine', 'History'],
    }, speler);
    assert.equal(gevuld.status, 200, JSON.stringify(gevuld.body));
    assert.equal(gevuld.body.profiel.wis, 17, 'de background legt er +2 bovenop');
    assert.equal(gevuld.body.profiel.saveProfs, 'wis,cha', 'de saves komen uit de class');
    assert.match(gevuld.body.profiel.skillProfs, /religion/, 'en de skills van de background');
    assert.equal(gevuld.body.nakijk.kanWeg, true);

    const ingediend = await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler);
    assert.equal(ingediend.status, 200, JSON.stringify(ingediend.body));
    assert.equal(ingediend.body.concept.status, 'wacht');

    // ── de DM ──────────────────────────────────────────────────────────────
    const open = await req(server, 'GET', '/api/personage-concepten', null, dm);
    assert.equal(open.body.concepten.length, 1);
    assert.equal(open.body.concepten[0].concept.naam, 'Brigitta Veenstra');

    const gegund = await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm);
    assert.equal(gegund.status, 200, JSON.stringify(gegund.body));
    const eid = gegund.body.entityId;

    const kaartje = (entities().personages || []).find(e => e.id === eid);
    assert.ok(kaartje, 'nu pas is er een kaartje');
    assert.equal(kaartje.subtype, 'speler', 'anders staat hij niet in de inloglijst');
    assert.equal(kaartje.data.groep, groepId);
    assert.equal(kaartje.data.klasse, 'Cleric');

    const st = dmState();
    assert.equal(st.playerProfiles[eid].klasse, 'Cleric');
    assert.equal(st.playerProfiles[eid].hitDie, '1d8');
    // d8 + CON 15 (+2) = 10
    assert.deepEqual(st.playerHp[eid], { current: 10, max: 10 });
    assert.equal(st.conceptPersonages[id].status, 'gegund');
  });

  it('stuurt een concept terug met een reden, en dan mag je verder', async () => {
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Krelis' });
    const speler = start.cookie;
    const id = start.body.concept.id;
    await req(server, 'PATCH', `/api/personage-concept/${id}`,
      { species: 'Human', klasse: 'Fighter', background: 'Soldier',
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } }, speler);
    await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler);

    const terug = await req(server, 'POST', `/api/personage-concept/${id}/terug`,
      { reden: 'We spelen zonder Fighters deze keer.' }, dm);
    assert.equal(terug.status, 200);
    assert.equal(dmState().conceptPersonages[id].status, 'terug');
    assert.match(dmState().conceptPersonages[id].reden, /zonder Fighters/);
    assert.equal((entities().personages || []).some(e => e.name === 'Krelis'), false, 'geen half kaartje');

    // Eraan verder werken haalt hem uit de wachtkamer.
    const verder = await req(server, 'PATCH', `/api/personage-concept/${id}`, { klasse: 'Ranger' }, speler);
    assert.equal(verder.body.concept.status, 'bezig');
  });

  it('laat een ander niet aan jouw concept zitten', async () => {
    const mijn = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink', naam: 'Pelle' });
    const ander = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink', naam: 'Aafke' });
    const r = await req(server, 'PATCH', `/api/personage-concept/${mijn.body.concept.id}`,
      { naam: 'Gekaapt' }, ander.cookie);
    assert.equal(r.status, 403);
  });

  it('zegt wat er nog mist in plaats van het tegen te houden', async () => {
    const start = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink' });
    const id = start.body.concept.id;
    const r = await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, start.cookie);
    assert.equal(r.status, 400);
    assert.match(r.body.error, /naam/i, 'zonder naam gaat hij niet weg');

    // Een class die te weinig skills heeft is een opmerking, geen blokkade.
    await req(server, 'PATCH', `/api/personage-concept/${id}`,
      { naam: 'Teun', species: 'Human', klasse: 'Rogue', skills: [],
        scores: { str: 10, dex: 15, con: 12, int: 13, wis: 10, cha: 14 } }, start.cookie);
    const tweede = await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, start.cookie);
    assert.equal(tweede.status, 200, 'hij mag weg');
    assert.ok(tweede.body.nakijk.opmerkingen.some(o => /skills/i.test(o)), 'maar de DM leest het');
  });

  // ── Fase 2: wat hij kent en wat hij draagt ────────────────────────────────
  it('schrijft spreuken, spullen en goud weg bij het gunnen', async () => {
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Zwaantje' });
    const speler = start.cookie;
    const id = start.body.concept.id;
    assert.ok(start.body.bronnen.spreuken.length > 300, 'de spreuken gaan kaal mee');
    assert.ok(start.body.bronnen.wapens.length > 20, 'en de wapens');
    const bgAcolyte = start.body.bronnen.backgrounds.find(b => b.naam === 'Acolyte');
    assert.equal(bgAcolyte.opties.length, 2, 'de A-of-B van zijn background staat uit elkaar');
    assert.equal(bgAcolyte.opties[1].goud, 50);

    const guidance = start.body.bronnen.spreuken.find(sp => sp.naam === 'Guidance');
    const r = await req(server, 'PATCH', `/api/personage-concept/${id}`, {
      species: 'Human', klasse: 'Cleric', background: 'Acolyte', level: 1, methode: 'array',
      scores: { str: 13, dex: 12, con: 14, int: 10, wis: 15, cha: 8 },
      skills: ['Medicine', 'History'],
      spreuken: [guidance.index],
      bgOptie: 'A', harnas: 'srd-2024_scale-mail', schild: true, wapen: 'srd-2024_mace',
    }, speler);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    // Scale mail 14 + Dex 1 (cap 2) + schild 2
    assert.equal(r.body.profiel.ac, '17', 'het harnas telt mee in de AC');
    assert.ok(r.body.slots['1'], 'een Cleric van level 1 heeft slots');
    assert.deepEqual([r.body.castPer.Cleric.cantrips, r.body.castPer.Cleric.voorbereid, r.body.castPer.Cleric.lijst], [3, 4, ['Cleric']], 'en de tellers van zijn class');

    await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler);
    const gegund = await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm);
    const eid = gegund.body.entityId;
    const st = dmState();
    assert.ok((st.playerSpells[eid] || []).some(sp => sp.name === 'Guidance'), 'de spreuk staat in zijn boek');
    const spullen = (st.playerItems[eid] || []).map(i => i.name);
    assert.ok(spullen.includes('Holy Symbol'), 'wat zijn background gaf');
    assert.ok(spullen.includes('Scale Mail'), 'en wat hij koos');
    assert.ok(spullen.includes('Shield'));
    assert.equal(st.playerCurrency[eid].fl, 8, 'en het goud van optie A');
  });

  it('rolt één keer op de trinkettafel van de DM', async () => {
    const tafel = await req(server, 'POST', '/api/tables',
      { name: 'Rommel', type: 'list', entries: ['Een gedeukte vingerhoed'] }, dm);
    assert.equal(tafel.status, 201, JSON.stringify(tafel.body));
    await req(server, 'PUT', '/api/meta/personage-maken',
      { aan: true, maxLevel: 1, trinketTafel: tafel.body.id }, dm);

    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Fiebe' });
    assert.equal(start.body.bronnen.trinketTafel, 'Rommel', 'de wizard weet hoe de tafel heet');
    const r = await req(server, 'POST', `/api/personage-concept/${start.body.concept.id}/trinket`, null, start.cookie);
    assert.equal(r.body.trinket, 'Een gedeukte vingerhoed');
    // Nog eens rollen tot je iets leuks hebt is geen worp meer.
    const nogmaals = await req(server, 'POST', `/api/personage-concept/${start.body.concept.id}/trinket`, null, start.cookie);
    assert.equal(nogmaals.body.alGerold, true);
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 1 }, dm);
  });

  it('vraagt de ability score improvement die hij onderweg had gekregen, met de sleutel van de tijdlijn', async () => {
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 5 }, dm);
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Boudewijn' });
    const id = start.body.concept.id;
    const r = await req(server, 'PATCH', `/api/personage-concept/${id}`,
      { species: 'Human', klasse: 'Fighter', level: 5, methode: 'array',
        scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } }, start.cookie);
    assert.deepEqual(r.body.groeiSlots.map(s => s.sleutel), ['Fighter|4|Ability Score Improvement']);
    assert.ok(r.body.nakijk.opmerkingen.some(o => /Fighter 4/.test(o)), 'een lege keuze staat erbij');
    assert.equal(r.body.profiel.profBonus, '+3', 'level 5 rekent mee');
    assert.equal(r.body.profiel.hitDie, '5d10');

    const gekozen = await req(server, 'PATCH', `/api/personage-concept/${id}`,
      { groei: { 'Fighter|4|Ability Score Improvement': { keuze: 'asi', asi: { str: 2, dex: 5 } } } }, start.cookie);
    assert.equal(gekozen.body.profiel.str, 17, '+2 op Strength');
    assert.equal(gekozen.body.profiel.dex, 14, 'en niet meer dan twee punten in totaal');
    assert.deepEqual(JSON.parse(gekozen.body.profiel.featChoices),
      { 'Fighter|4|Ability Score Improvement': 'Ability Score Improvement' });
    assert.ok(!gekozen.body.nakijk.opmerkingen.some(o => /Fighter 4/.test(o)));

    // Terug naar level 3: dan bestaat dat vakje niet meer, en de keuze ook niet.
    const lager = await req(server, 'PATCH', `/api/personage-concept/${id}`, { level: 3 }, start.cookie);
    assert.deepEqual(lager.body.concept.groei, {});
    assert.equal(lager.body.profiel.str, 15);
  });

  // ── Fase 3: twee classes, een portret en papier ───────────────────────────
  it('verdeelt zijn levels over twee classes', async () => {
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 5 }, dm);
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Hidde' });
    const id = start.body.concept.id;
    const r = await req(server, 'PATCH', `/api/personage-concept/${id}`, {
      species: 'Human', klasse: 'Fighter', level: 5, multiKlasse: 'Rogue', multiKlasseLevel: 2,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
      skills: ['Athletics', 'Perception'],
    }, start.cookie);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.profiel.multiclass, 'true');
    assert.equal(r.body.profiel.klasseLevel, '3');
    assert.equal(r.body.profiel.multiKlasseLevel, '2');
    // Elk level telt met de hit die van zijn eigen class.
    assert.equal(r.body.profiel.hitDie, '3d10 + 2d8');

    // Meer levels in de tweede class dan je hebt kan niet.
    const teveel = await req(server, 'PATCH', `/api/personage-concept/${id}`, { multiKlasseLevel: 9 }, start.cookie);
    assert.equal(teveel.body.concept.multiKlasseLevel, 4, 'er blijft minstens één level over voor de eerste');
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 1 }, dm);
  });

  it('waarschuwt als hij de eisen voor multiclassen niet haalt', async () => {
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 5 }, dm);
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Wobbe' });
    const r = await req(server, 'PATCH', `/api/personage-concept/${start.body.concept.id}`, {
      species: 'Human', klasse: 'Wizard', level: 3, multiKlasse: 'Paladin', multiKlasseLevel: 1,
      scores: { str: 8, dex: 14, con: 13, int: 15, wis: 10, cha: 10 },
    }, start.cookie);
    assert.ok(r.body.nakijk.opmerkingen.some(o => /Paladin/.test(o) && /Strength 13/.test(o)),
      'de eis staat erbij, maar hij mag het wel vragen');
    assert.equal(r.body.nakijk.kanWeg, true, 'voorrekenen, niet blokkeren');
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 1 }, dm);
  });

  it('laat een speler zijn eigen blad afdrukken, en dat van een ander niet', async () => {
    // Iemand die alleen het partywachtwoord typte is nog geen personage.
    const bezoeker = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink' });
    const zonder = await req(server, 'GET', '/api/mijn/sheet', null, bezoeker.cookie);
    assert.equal(zonder.status, 401);

    // De eerste test maakte Brigitta; die kan inloggen en zijn blad ophalen.
    const spelers = await req(server, 'GET', '/api/auth/players');
    const brigitta = spelers.body.find(p => p.name === 'Brigitta Veenstra');
    assert.ok(brigitta, 'ze staat in de inloglijst');
    const login = await req(server, 'POST', '/api/auth/player-login',
      { campagne: 'grisburgh', characterId: brigitta.id, password: 'rinkeldekink' });
    assert.equal(login.status, 200, JSON.stringify(login.body));

    const blad = await req(server, 'GET', '/api/mijn/sheet', null, login.cookie);
    assert.equal(blad.status, 200);
    assert.match(String(blad.body), /Brigitta Veenstra/, 'haar naam staat op het blad');
    assert.match(String(blad.body), /Cleric/);
  });

  // ── Varianten: een species met een tweede laag ────────────────────────────
  it('kent een variant als houder onder een species', async () => {
    // Zoals een subclass onder een class: eigen houder, eigen features.
    const gemaakt = await req(server, 'POST', '/api/progression/houder',
      { soort: 'variant', bron: 'Tiefling', naam: 'Veenlegaat', boek: 'Eigen wereld',
        variantLabel: 'Fiendish Legacy' }, dm);
    assert.equal(gemaakt.status, 200, JSON.stringify(gemaakt.body));

    const feature = await req(server, 'POST', '/api/progression/feature',
      { soort: 'variant', bron: 'Tiefling', sub: 'Veenlegaat', level: 1,
        naam: 'Moerasgloed', desc: 'Hij gloeit.' }, dm);
    assert.equal(feature.status, 200, JSON.stringify(feature.body));

    const prog = JSON.parse(fs.readFileSync(
      path.join(DATA_DIR, 'campaigns', 'grisburgh', 'progression.json'), 'utf8'));
    const v = prog.species.Tiefling.varianten.Veenlegaat;
    assert.ok(v, 'de variant staat onder het species');
    assert.equal(v.levels['1'][0].name, 'Moerasgloed');
    assert.equal(prog.species.Tiefling.variantLabel, 'Fiendish Legacy');

    // En hij kan er ook weer uit, met zijn features mee.
    const weg = await req(server, 'POST', '/api/progression/houder/verwijderen',
      { soort: 'variant', bron: 'Tiefling', naam: 'Veenlegaat' }, dm);
    assert.equal(weg.status, 200, JSON.stringify(weg.body));
    const na = JSON.parse(fs.readFileSync(
      path.join(DATA_DIR, 'campaigns', 'grisburgh', 'progression.json'), 'utf8'));
    assert.equal(na.species.Tiefling.varianten.Veenlegaat, undefined);
  });

  it('vraagt de variant van een species en zet hem op het blad', async () => {
    const start = await req(server, 'POST', '/api/personage-concept',
      { wachtwoord: 'rinkeldekink', naam: 'Belle' });
    const tiefling = start.body.bronnen.species.find(s => s.naam === 'Tiefling');
    assert.equal(tiefling.variantLabel, 'Fiendish Legacy', 'de wizard weet hoe de keuze heet');
    // Geen vaste lijst meer: sinds de speciessectie uit een nagelopen campagne
    // komt draagt de Tiefling ook de legacies uit de oudere drukken, en die
    // lijst mag groeien. Waar het hier om gaat is dat de wizard aanbiedt wát er
    // staat — dus: de drie van 2024 zitten erin, en er is niets dubbels bij.
    for (const legacy of ['Abyssal', 'Chthonic', 'Infernal']) {
      assert.ok(tiefling.varianten.includes(legacy), `${legacy} wordt aangeboden`);
    }
    assert.equal(new Set(tiefling.varianten).size, tiefling.varianten.length, 'geen dubbele');

    const zonder = await req(server, 'PATCH', `/api/personage-concept/${start.body.concept.id}`,
      { species: 'Tiefling', klasse: 'Bard',
        scores: { str: 10, dex: 14, con: 12, int: 11, wis: 10, cha: 15 } }, start.cookie);
    assert.ok(zonder.body.nakijk.opmerkingen.some(o => /Fiendish Legacy/.test(o)),
      'zonder keuze staat er een opmerking');

    const met = await req(server, 'PATCH', `/api/personage-concept/${start.body.concept.id}`,
      { speciesVariant: 'Infernal' }, start.cookie);
    assert.equal(met.body.profiel.originVariant, 'Infernal', 'en hij belandt op het blad');
    assert.ok(!met.body.nakijk.opmerkingen.some(o => /Fiendish Legacy/.test(o)));
  });

  it('kent de instellingen van de DM', async () => {
    const r = await req(server, 'PUT', '/api/meta/personage-maken',
      { aan: true, methodes: ['array', 'pointbuy'], maxLevel: 3, trinketTafel: 'Rommel' }, dm);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.methodes, ['array', 'pointbuy']);
    assert.equal(r.body.maxLevel, 3);

    const start = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink', naam: 'Mees' });
    assert.deepEqual(start.body.instellingen.methodes, ['array', 'pointbuy']);

    // Uitgezet betekent uitgezet.
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: false }, dm);
    const nee = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink' });
    assert.equal(nee.status, 403);
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 1 }, dm);
  });

  it('neemt emotes mee: tot vier geluiden, die bij het gunnen zijn emotes worden', async () => {
    const start = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'rinkeldekink', naam: 'Hilde Hoornblazer' });
    const speler = start.cookie;
    const id = start.body.concept.id;
    // Een WAV-kop is genoeg om als geluid door te gaan.
    const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt '), Buffer.alloc(32)]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
    const nietGeluid = await upload(server, `/api/personage-concept/${id}/emote`, speler,
      { naam: 'a.png', type: 'image/png', inhoud: png });
    assert.equal(nietGeluid.status, 400, 'een plaatje is geen emote');

    const een = await upload(server, `/api/personage-concept/${id}/emote`, speler,
      { velden: { label: 'Hoorn' }, naam: 'hoorn.wav', type: 'audio/wav', inhoud: wav });
    assert.equal(een.status, 200, JSON.stringify(een.body));
    assert.equal(een.body.emotes[0].label, 'Hoorn');
    for (let i = 0; i < 3; i++) {
      await upload(server, `/api/personage-concept/${id}/emote`, speler, { naam: 'x.wav', type: 'audio/wav', inhoud: wav });
    }
    const vijfde = await upload(server, `/api/personage-concept/${id}/emote`, speler, { naam: 'x.wav', type: 'audio/wav', inhoud: wav });
    assert.equal(vijfde.status, 409, 'hooguit vier');

    // Zijn eigen geluid mag hij terugluisteren, ook al is hij nog niet ingelogd.
    const fileId = een.body.emotes[0].fileId;
    const luister = await req(server, 'GET', `/api/files/${fileId}`, null, speler);
    assert.equal(luister.status, 200);
    const vreemde = await req(server, 'GET', `/api/files/${fileId}`, null, null);
    assert.notEqual(vreemde.status, 200, 'een bezoeker zonder dat concept niet');

    // Eén weg, de naam van een andere bijgeschaafd.
    const lijst = (await req(server, 'GET', '/api/personage-concept', null, speler)).body.concept.emotes;
    await req(server, 'DELETE', `/api/personage-concept/${id}/emote/${lijst[3].id}`, null, speler);
    await req(server, 'PATCH', `/api/personage-concept/${id}`, {
      species: 'Dwarf', klasse: 'Cleric', background: 'Acolyte', level: 1, methode: 'array',
      scores: { str: 13, dex: 12, con: 14, int: 10, wis: 15, cha: 8 },
      bgBonus: { wis: 2, con: 1 }, skills: ['Medicine', 'History'],
      emotes: [{ id: lijst[1].id, label: 'Lach' }],
    }, speler);
    await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler);
    const gegund = await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm);
    assert.equal(gegund.status, 200, JSON.stringify(gegund.body));

    const sounds = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'sounds.json'), 'utf8'));
    const emotes = sounds.emotes[gegund.body.entityId];
    assert.equal(emotes.library.length, 3);
    assert.deepEqual(emotes.library.map(e => e.label), ['Hoorn', 'Lach', 'Emote']);
    assert.deepEqual(emotes.selected, emotes.library.map(e => e.id));
  });
});

// ── Scheppen: de randen van de maker ─────────────────────────────────────────
// Elke test hier hoort bij een randgeval dat bij het herontwerp boven kwam:
// data die de oude maker verkeerd las, een keuze die na een andere keuze bleef
// liggen, of iets dat bij het gunnen stil wegviel.
describe('Een personage scheppen: de randgevallen', () => {
  let server, io, dm;
  const camp = (...p) => path.join(DATA_DIR + '-s', 'campaigns', 'grisburgh', ...p);
  const lees = (n) => JSON.parse(fs.readFileSync(camp(n), 'utf8'));
  const nieuw = async (naam, extra = {}) => {
    const s = await req(server, 'POST', '/api/personage-concept', { wachtwoord: 'kiekeboe', naam });
    assert.equal(s.status, 200, JSON.stringify(s.body));
    const id = s.body.concept.id, speler = s.cookie;
    const patch = async (b) => req(server, 'PATCH', `/api/personage-concept/${id}`, b, speler);
    if (Object.keys(extra).length) await patch(extra);
    return { id, speler, patch, start: s.body };
  };
  const basis = { species: 'Human', klasse: 'Fighter', level: 1, methode: 'array',
    scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } };
  const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt '), Buffer.alloc(64)]);
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(64)]);

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR + '-s';
    if (fs.existsSync(DATA_DIR + '-s')) fs.rmSync(DATA_DIR + '-s', { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const groepen = await req(server, 'GET', '/api/groups', null, dm);
    const gid = (groepen.body.groups || groepen.body)[0].id;
    await req(server, 'PUT', `/api/groups/${gid}/password`, { password: 'kiekeboe' }, dm);
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 20 }, dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR + '-s', { recursive: true, force: true });
  });

  it('leest een background met "and" en met "choose one" als echte skills', async () => {
    const { start, patch } = await nieuw('Saskia');
    const bg = (n) => start.bronnen.backgrounds.find(b => b.naam === n);
    assert.deepEqual(bg('Aberrant Heir').skills, ['History', 'Intimidation'], 'niet één skill "History and Intimidation"');
    assert.ok(bg('Urban Bounty Hunter').skillKeuze?.uit.includes('Stealth'));
    assert.equal(bg('Artisan').toolKeuze, true);
    assert.equal(bg('Anthropologist').opties[0].goud, 10, 'het geld uit het buideltje');

    // Een "choose one" telt pas als hij gekozen is, en op het blad staat de
    // keuze — niet de zin uit het boek.
    const r = await patch({ ...basis, background: 'Urban Bounty Hunter', bgKeuze: { skills: ['Stealth'], tool: "Thieves' Tools" } });
    assert.match(r.body.profiel.skillProfs, /stealth/);
    assert.ok(!r.body.nakijk.opmerkingen.some(o => /laat nog een skill kiezen/.test(o)));
  });

  // Een background van vóór de Player's Handbook 2024 verhoogt geen abilities:
  // die verhoging en de origin feat kwamen pas met dat boek. Eerder heette dat
  // hier "vrij verdeeld", en dat las als toestemming — de maker gaf er dan +3
  // bij bovenop de eigen feature van die background.
  it('verhoogt niets bij een background van vóór 2024, en zegt het als er tóch iets staat', async () => {
    const { patch } = await nieuw('Teun');
    const r = await patch({ ...basis, background: 'Anthropologist', bgBonus: { str: 2, con: 1 } });
    assert.ok(r.body.nakijk.opmerkingen.some(o => /vóór de Player's Handbook 2024/.test(o)),
      'hij zegt dat deze background niets verhoogt');
    const schoon = await patch({ bgBonus: {} });
    assert.ok(!schoon.body.nakijk.opmerkingen.some(o => /verhoging/.test(o)),
      'en zonder verhoging valt er niets op te merken');
  });

  // **De crux van de keuze-ronde**: wat een feature je laat kiezen moet op het
  // blad landen. Anders staat de keuze wel op het personage en rekent het blad
  // er niets mee — dan is het een aantekening en geen regel.
  it('laat een keuze van een feature landen als proficiency en als expertise', async () => {
    // Een feature een keuze geven, zoals de DM dat in het Heldenboek doet.
    const prog = (await req(server, 'GET', '/api/progression', null, dm)).body;
    const rij = prog.classes.Rogue.levels['1'].find(f => f.name === 'Expertise');
    assert.ok(rij, 'de Rogue heeft Expertise op level 1');
    const zet = await req(server, 'POST', '/api/progression/feature', {
      soort: 'class', bron: 'Rogue', level: 1, naam: 'Expertise', desc: rij.desc || '',
      oud: { soort: 'class', bron: 'Rogue', level: 1, naam: 'Expertise' },
      keuze: { soort: 'skill', aantal: 2, uit: 'eigen', geeft: 'expertise' },
    }, dm);
    assert.strictEqual(zet.status, 200, JSON.stringify(zet.body));
    assert.strictEqual(zet.body.regel.keuze.geeft, 'expertise');

    const { patch } = await nieuw('Sluipvoet');
    const r = await patch({ ...basis, klasse: 'Rogue', level: 1, skills: ['Stealth', 'Perception'] });
    const slot = (r.body.keuzeSlots || []).find(s => s.naam === 'Expertise');
    assert.ok(slot, 'de maker biedt de keuze aan');
    assert.deepStrictEqual(slot.opties.sort(), ['Perception', 'Stealth'],
      'en alleen uit de skills die hij al heeft');
    assert.ok((r.body.nakijk.opmerkingen || []).some(o => /Expertise/.test(o)),
      'zolang er niets gekozen is, staat het als opmerking');

    const na = await patch({ keuzes: { [slot.sleutel]: ['Stealth', 'Perception'] } });
    const profs = JSON.parse(na.body.profiel.skillProfs);
    assert.strictEqual(profs.stealth, 'expert', 'Stealth is expert geworden');
    assert.strictEqual(profs.perception, 'expert');
    assert.ok(!(na.body.nakijk.opmerkingen || []).some(o => /Expertise/.test(o)),
      'en de opmerking is weg');
  });

  it('neemt niet meer keuzes aan dan de feature toestaat', async () => {
    const { patch } = await nieuw('Gretig');
    const r = await patch({ ...basis, klasse: 'Rogue', level: 1, skills: ['Stealth', 'Perception', 'Acrobatics'] });
    const slot = (r.body.keuzeSlots || []).find(s => s.naam === 'Expertise');
    const na = await patch({ keuzes: { [slot.sleutel]: ['Stealth', 'Perception', 'Acrobatics'] } });
    assert.strictEqual((na.body.concept.keuzes[slot.sleutel] || []).length, 2,
      'er mogen er twee, dus het worden er twee');
  });

  it('ruimt op wat door een andere keuze zinloos werd', async () => {
    const { patch } = await nieuw('Willemijn');
    await patch({ ...basis, level: 4, subclass: 'Champion', background: 'Soldier',
      skills: ['Perception', 'Survival'],
      groei: { 'Fighter|4|Ability Score Improvement': { keuze: 'asi', asi: { str: 2 } } } });
    // Een background die Athletics geeft haalt die uit de class-skills.
    let r = await patch({ skills: ['Athletics', 'Perception'] });
    assert.deepEqual(r.body.concept.skills, ['Perception'], 'Soldier geeft Athletics al');
    // Een andere class: weg met de subclass, de skills en de groei van de Fighter.
    r = await patch({ klasse: 'Wizard' });
    assert.equal(r.body.concept.subclass, '');
    assert.deepEqual(r.body.concept.skills, []);
    assert.deepEqual(Object.keys(r.body.concept.groei), []);
    // Dezelfde class twee keer is geen multiclass.
    r = await patch({ multiKlasse: 'Wizard', multiKlasseLevel: 2 });
    assert.equal(r.body.concept.multiKlasse, '');
  });

  it('rolt op de server, en een herkansing is er alleen als de DM hem gaf', async () => {
    const { id, speler, patch } = await nieuw('Gijs');
    const eerste = await req(server, 'POST', `/api/personage-concept/${id}/rol`, {}, speler);
    assert.equal(eerste.status, 200, JSON.stringify(eerste.body));
    assert.equal(eerste.body.concept.worpen.length, 6);
    for (const w of eerste.body.concept.worpen) {
      assert.equal(w.stenen.length, 4);
      assert.equal(w.totaal, w.stenen.reduce((a, b) => a + b) - Math.min(...w.stenen), 'de laagste valt af');
    }
    const nog = await req(server, 'POST', `/api/personage-concept/${id}/rol`, {}, speler);
    assert.equal(nog.status, 409, 'standaard: wat je rolt, dat is het');
    // Zelf worpen meesturen telt niet.
    const vals = await patch({ worpen: [18, 18, 18, 18, 18, 18], scores: { str: 18, dex: 18, con: 18, int: 18, wis: 18, cha: 18 } });
    assert.notDeepEqual(vals.body.concept.worpen.map(w => w.totaal), [18, 18, 18, 18, 18, 18]);
    assert.ok(vals.body.nakijk.opmerkingen.some(o => /niet de zes worpen/.test(o)));

    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 20, rerolls: 1 }, dm);
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/rol`, {}, speler)).status, 200);
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/rol`, {}, speler)).status, 409);
    await req(server, 'PUT', '/api/meta/personage-maken', { aan: true, maxLevel: 20 }, dm);
  });

  it('biedt niet aan wat de DM in het Heldenboek verborg, en weigert het bij het insturen', async () => {
    const { patch, id, speler } = await nieuw('Otto', basis);
    await req(server, 'PUT', '/api/meta/heldenboek/verborgen', { classes: ['Fighter'], subclasses: [] }, dm);
    const s = await req(server, 'GET', '/api/personage-concept', null, speler);
    assert.equal(s.body.bronnen.klassen.some(k => k.naam === 'Fighter'), false);
    const r = await patch({ naam: 'Otto' });
    assert.ok(r.body.nakijk.fouten.some(f => /Fighter staat aan deze tafel niet open/.test(f)));
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler)).status, 400);
    await req(server, 'PUT', '/api/meta/heldenboek/verborgen', { classes: [], subclasses: [] }, dm);
  });

  it('gunt maar één keer, en niet terwijl de speler er weer mee bezig is', async () => {
    const { id, speler, patch } = await nieuw('Dirk', basis);
    await patch({ skills: ['Perception', 'Survival'] });
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler)).status, 200);
    // Hij werkt toch nog even verder: dan haalt hij hem terug.
    const bezig = await patch({ naam: 'Dirk de Tweede' });
    assert.equal(bezig.body.concept.status, 'bezig');
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm)).status, 409);
    await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler);
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm)).status, 200);
    assert.equal((await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm)).status, 409, 'geen tweede kaartje');
    assert.equal(lees('entities.json').personages.filter(e => e.name === 'Dirk de Tweede').length, 1);
  });

  it('neemt alles mee bij het gunnen: verhaal, geheimen, feats, spreuken, filmpje en beurtklank', async () => {
    // Een eigen spreuk van deze campagne hoort in het boek te belanden.
    const eigen = await req(server, 'POST', '/api/spreuken/eigen', { name: 'Knaagvuur', level: 1, school: 'Evocation', classes: ['Wizard'] }, dm);
    assert.ok([200, 201].includes(eigen.status), JSON.stringify(eigen.body));
    const { id, speler, patch, start } = await nieuw('Rozalie');
    assert.ok(start.bronnen.spreuken.some(sp => sp.index === eigen.body.index), 'de maker kent de eigen spreuk');
    const cantrips = start.bronnen.spreuken.filter(sp => sp.niveau === 0 && sp.klassen.includes('Wizard')).slice(0, 3).map(sp => sp.index);
    const cleric = start.bronnen.spreuken.filter(sp => sp.niveau === 0 && sp.klassen.includes('Cleric')).slice(0, 2).map(sp => sp.index);
    let r = await patch({
      species: 'Aarakocra', klasse: 'Wizard', level: 4, methode: 'array', background: 'Acolyte',
      scores: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 }, bgBonus: { int: 2, wis: 1 },
      skills: ['Arcana', 'History'],
      groei: { 'Wizard|4|Ability Score Improvement': { keuze: 'feat', feat: 'Alert', plus: 'dex' } },
      verhaal: 'Ze groeide op tussen de duiven op de kerktoren.',
      geheimen: [{ tekst: 'Ze heeft het klooster in brand gestoken.' }],
    });
    assert.equal(r.body.profiel.flySpeed, '30 ft', 'Aarakocra vliegt — uit species-basis');
    assert.equal(r.body.profiel.dex, 15, 'de +1 van de feat');
    assert.deepEqual(r.body.spreukFeats.map(f => f.naam), ['Magic Initiate (Cleric)'], 'de feat van Acolyte geeft spreuken');
    r = await patch({ spreukenPer: { Wizard: [...cantrips, eigen.body.index], 'feat:Magic Initiate (Cleric)': cleric } });
    assert.ok(r.body.concept.spreuken.includes(eigen.body.index));

    await upload(server, `/api/personage-concept/${id}/video`, speler, { naam: 'v.mp4', type: 'video/mp4', inhoud: mp4 });
    const beurt = await upload(server, `/api/personage-concept/${id}/emote`, speler,
      { velden: { soort: 'beurt', label: 'Kraai' }, naam: 'b.wav', type: 'audio/wav', inhoud: wav });
    assert.equal(beurt.status, 200, JSON.stringify(beurt.body));
    assert.equal((beurt.body.emotes || []).length, 0, 'een beurtklank is geen emote');
    assert.equal((await req(server, 'GET', `/api/files/${id}_video`, null, speler)).status, 200, 'hij ziet zijn eigen filmpje');

    await req(server, 'POST', `/api/personage-concept/${id}/indienen`, null, speler);
    const g = await req(server, 'POST', `/api/personage-concept/${id}/gunnen`, null, dm);
    assert.equal(g.status, 200, JSON.stringify(g.body));
    const eid = g.body.entityId;
    const kaartje = lees('entities.json').personages.find(e => e.id === eid);
    assert.equal(kaartje.data.desc, 'Ze groeide op tussen de duiven op de kerktoren.');
    const geheimen = JSON.parse(kaartje.data.geheimen);
    assert.equal(geheimen[0].tekst, 'Ze heeft het klooster in brand gestoken.');
    assert.ok(geheimen[0].id, 'met een eigen id, om per regel te onthullen');

    const st = lees('dm-state.json');
    assert.deepEqual(JSON.parse(st.playerProfiles[eid].featChoices), { 'Wizard|4|Ability Score Improvement': 'Alert' });
    const traits = st.playerTraits[eid].map(t => t.name);
    assert.ok(traits.includes('Alert') && traits.includes('Magic Initiate (Cleric)'));
    assert.ok(st.playerTraits[eid].some(t => t.index === 'progression-Wizard|4|Ability Score Improvement'),
      'zelfde index als de tijdlijn, zodat die hem niet nog eens toevoegt');
    const boek = st.playerSpells[eid].map(s => s.index);
    assert.ok(boek.includes(eigen.body.index), 'de eigen spreuk staat in zijn boek');
    for (const i of cleric) assert.ok(boek.includes(i), 'en de spreuken van Magic Initiate');

    assert.ok(fs.readdirSync(camp('files')).some(f => f.startsWith(`${eid}_video`)), 'het filmpje staat onder het kaartje');
    assert.equal(lees('sounds.json').playerTurn[eid], `${id}_beurt`);
  });

  it('laat wie een personage maakt de kaartplaten uit het Heldenboek zien, en verder niets', async () => {
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
    for (const fid of ['hb_plaat', 'geheime_kaart']) {
      await upload(server, `/api/files/${fid}`, dm, { naam: 'p.png', type: 'image/png', inhoud: png });
    }
    const meta = lees('meta.json');
    meta.heldenboek = { ...(meta.heldenboek || {}), klassen: { Wizard: { id: 'hb_plaat', focus: '50% 20%' } } };
    fs.writeFileSync(camp('meta.json'), JSON.stringify(meta));
    const { speler, start } = await nieuw('Pieter');
    assert.deepEqual(start.bronnen.klassen.find(k => k.naam === 'Wizard').beeld, { id: 'hb_plaat', focus: '50% 20%' });
    assert.equal((await req(server, 'GET', '/api/files/hb_plaat', null, speler)).status, 200);
    assert.notEqual((await req(server, 'GET', '/api/files/geheime_kaart', null, speler)).status, 200);
  });
});
