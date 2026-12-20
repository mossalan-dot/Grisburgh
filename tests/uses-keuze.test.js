// **Niet elk "uses" is een aantal.**
//
// *Armor Model* van een Armorer geeft je geen drie bolletjes maar één gekozen
// stand — Dreadnaught, Guardian of Infiltrator — en die mag je bij een Short
// of Long Rest opnieuw kiezen. Een Battle Master mag bij elk **nieuw level**
// een maneuver inruilen; dat is hetzelfde ding op een ander moment. Dus is het
// een variant van Uses: `formule: 'keuze'` met `opties`, en `terug` zegt
// wanneer je opnieuw mag.
//
// **En het landt in de bak die de speler ziet.** Dat was de vondst onderweg:
// een Uses-benefit schreef naar `playerTrackers`, en die staat nergens in de
// app — alleen op het geprinte blad. De vijf handlers die hem ooit tekenden
// wijzen naar id's die geen renderer meer maakt (`.player-tracker-row`,
// `#tracker-name`). Gemeten op productie: in de hele campagne stond er
// precies één tracker, "test 0/3" — hoe het eruitziet als iemand het één keer
// probeert. `playerTraits` hangt aan de kaart van de feature in Progressie,
// dáár kijk je, en draagt sinds vandaag ook `terug` zodat een rust hem bijvult.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const W = path.join(__dirname, '..');
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-useskeuze-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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

describe('Een keuze is een vorm van Uses', () => {
  it('rekent er geen aantal uit en schrijft de zin anders', async () => {
    const g = await import('../public/js/geeft.js');
    const d = { soort: 'bron', naam: 'Armor Model', formule: 'keuze',
                opties: 'Dreadnaught, Guardian, Infiltrator', terug: 'kort' };
    assert.equal(g.usesUit(d, { level: 9 }), 0, 'een keuze krijgt een aantal');
    assert.deepEqual(g.optiesUit(d), ['Dreadnaught', 'Guardian', 'Infiltrator']);
    const zin = g.geeftTekst([d]);
    assert.match(zin, /je kiest één van: Dreadnaught, Guardian, Infiltrator/);
    assert.match(zin, /kies opnieuw na een Short or Long Rest/,
      'hij zegt "terug na" — maar er komt niets terug, je mag opnieuw kiezen');
  });

  it('geeft de teller zijn opties mee en laat hem geen bolletjes beloven', async () => {
    const g = await import('../public/js/geeft.js');
    const { tellers } = g.voorstelVoorBlad(
      [{ soort: 'bron', naam: 'Armor Model', formule: 'keuze', opties: ['Guardian', 'Infiltrator'], terug: 'kort' }],
      { level: 3 }, 'Armor Model, level 3');
    assert.equal(tellers.length, 1);
    assert.deepEqual(tellers[0].opties, ['Guardian', 'Infiltrator']);
    assert.equal(tellers[0].max, 0);
  });

  it('kent een nieuw level als moment', async () => {
    const g = await import('../public/js/geeft.js');
    assert.ok(g.TERUG_OPTIES.some(o => o.v === 'level'),
      'een Battle Master ruilt bij elk level een maneuver in; dat is geen rust');
    const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');
    const m = api.match(/const _GEEFT_TERUG = \[([^\]]*)\]/);
    assert.ok(m && /'level'/.test(m[1]), 'de server filtert het moment weg');
  });
});

describe('Een keuze op het blad van een speler', () => {
  let server, io, dm, speler;
  const PC = 'e_keuze_pc';
  const GROEP = 'g_uk';
  const pad = () => path.join(DATA_DIR, 'campaigns', 'useskeuze');
  const lees = (f) => JSON.parse(fs.readFileSync(path.join(pad(), f), 'utf8'));
  const schrijf = (f, d) => fs.writeFileSync(path.join(pad(), f), JSON.stringify(d, null, 2));
  const traits = () => lees('dm-state.json').playerTraits?.[PC] || [];

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    const storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));
    storage.createCampaign('useskeuze', { appTitle: 'Keuzeproef' });

    schrijf('dm-state.json', {
      dmPassword: 'useskeuze-dm',
      activeGroup: GROEP,
      groups: { [GROEP]: { name: 'Proef', password: 'proef' } },
      playerProfiles: { [PC]: { klasse: 'Artificer', level: 3, subclass: 'Armorer' } },
      playerHp: { [PC]: { current: 20, max: 20 } },
    });
    const ent = lees('entities.json');
    ent.personages = [{ id: PC, name: 'Proefsmid', subtype: 'speler', data: { groep: GROEP, klasse: 'Artificer' } }];
    schrijf('entities.json', ent);

    dm     = (await req(server, 'POST', '/api/auth/login', { campagne: 'useskeuze', password: 'useskeuze-dm' })).cookie;
    speler = (await req(server, 'POST', '/api/auth/player-login', { campagne: 'useskeuze', characterId: PC, password: 'proef' })).cookie;
    assert.ok(dm && speler);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('zet hem op de featurekaart, niet in de onzichtbare bak', async () => {
    const r = await req(server, 'POST', `/api/player-traits/${PC}`, {
      name: 'Armor Model', source: 'benefit', maxUses: 0, terug: 'kort',
      opties: ['Dreadnaught', 'Guardian', 'Infiltrator'], bron: 'Armor Model, level 3',
    }, speler);
    assert.equal(r.status, 200);
    const t = traits()[0];
    assert.deepEqual(t.opties, ['Dreadnaught', 'Guardian', 'Infiltrator']);
    assert.equal(t.terug, 'kort', 'zonder dit vult geen enkele rust hem bij');
    assert.equal(t.kiesOpen, true, 'een verse keuze staat niet open');
    assert.deepEqual(lees('dm-state.json').playerTrackers || {}, {},
      'hij belandt alsnog in playerTrackers — de bak die nergens getoond wordt');
  });

  it('neemt alleen een keuze aan die in zijn eigen lijst staat', async () => {
    const id = traits()[0].id;
    const mis = await req(server, 'PATCH', `/api/player-traits/${PC}/${id}`, { gekozen: 'Veenpak' }, speler);
    assert.equal(mis.status, 409);
    const ok = await req(server, 'PATCH', `/api/player-traits/${PC}/${id}`, { gekozen: 'Guardian' }, speler);
    assert.equal(ok.status, 200);
    assert.equal(traits()[0].gekozen, 'Guardian');
    assert.ok(!traits()[0].kiesOpen, 'het keuzemoment blijft openstaan nadat je koos');
  });

  it('zet het keuzemoment weer open bij een korte rust, en houdt wat je koos', async () => {
    const r = await req(server, 'POST', '/api/party/short-rest', {}, dm);
    assert.equal(r.status, 200);
    const t = traits()[0];
    assert.equal(t.kiesOpen, true, 'na een rust mag je niet opnieuw kiezen');
    assert.equal(t.gekozen, 'Guardian', 'wat je was is gewist — dan sta je zonder stand aan tafel');
    const regel = (r.body.trackers || []).find(x => x.keuze);
    assert.ok(regel, 'de rust meldt het niet');
    assert.equal(regel.gekozen, 'Guardian');
  });

  it('meldt op het spelerstabblad dat er nog iets te kiezen is', async () => {
    const r = await req(server, 'GET', `/api/characters/${PC}/level-up`, null, speler);
    assert.equal(r.status, 200);
    const open = (r.body.openKiezen || []);
    assert.equal(open.length, 1, 'de speler krijgt geen melding dat hij mag kiezen');
    assert.equal(open[0].naam, 'Armor Model');
    assert.equal(open[0].gekozen, 'Guardian');
    assert.deepEqual(open[0].opties, ['Dreadnaught', 'Guardian', 'Infiltrator']);
  });

  it('sluit het moment zodra je gekozen hebt', async () => {
    const id = traits()[0].id;
    await req(server, 'PATCH', `/api/player-traits/${PC}/${id}`, { gekozen: 'Infiltrator' }, speler);
    const r = await req(server, 'GET', `/api/characters/${PC}/level-up`, null, speler);
    assert.deepEqual(r.body.openKiezen, [], 'de melding blijft staan nadat je koos');
  });

  it('een keuze op "bij een nieuw level" blijft bij een rust met rust', async () => {
    const st = lees('dm-state.json');
    st.playerTraits[PC].push({ id: 'tr_man', name: 'Maneuvers', terug: 'level',
                               opties: ['Ambush', 'Riposte'], gekozen: 'Ambush' });
    schrijf('dm-state.json', st);
    await req(server, 'POST', '/api/party/long-rest', {}, dm);
    const man = traits().find(t => t.id === 'tr_man');
    assert.ok(!man.kiesOpen, 'een rust zet een level-keuze open');
  });
});

describe('De bolletjes die een feature geeft komen ook terug', () => {
  // Dit was de tweede helft van dezelfde scheiding: `playerTraits` had de
  // bolletjes die je ziet maar geen `terug`, dus vulde geen enkele rust ze bij
  // en moest je ze met de hand uitvinken. Dat vergeet je.
  const api = fs.readFileSync(path.join(W, 'routes/api.js'), 'utf8');

  it('vult een trait met `terug` bij, naast de oude trackers', () => {
    // Het vierde argument is het **nieuwe level**: een herinnering kan op één
    // level slaan ("bij level 11") en moet dan niet bij elk ander afgaan.
    assert.match(api, /function _traitsBijvullen\(dmState, spelerIds, soort, level = 0\)/,
      'er is geen bijvulling voor de bak die de speler ziet');
    for (const soort of ['lang', 'kort']) {
      const re = new RegExp(`_traitsBijvullen\\(dmState, spelers\\.map\\(e => e\\.id\\), '${soort}'\\)`);
      assert.match(api, re, `de ${soort}e rust vult de featurekaart niet bij`);
    }
  });

  it('laat de Uses-benefit op de featurekaart landen', () => {
    const rp = fs.readFileSync(path.join(W, 'public/js/render-progressie.js'), 'utf8');
    assert.match(rp, /await api\.post\(`\/player-traits\/\$\{charId\}`, \{/,
      'de benefit schrijft nog naar de bak die nergens getoond wordt');
    assert.ok(!/player-trackers\/\$\{charId\}/.test(rp),
      'hij schrijft nog steeds naar playerTrackers');
  });

  it('toont een keuze ook op het geprinte blad', () => {
    const cs = fs.readFileSync(path.join(W, 'lib/character-sheet.js'), 'utf8');
    assert.match(cs, /keuze: \(t\.opties \|\| \[\]\)\.length/, 'de keuze komt niet op het blad');
    assert.match(cs, /r\.max > 0 \|\| r\.keuze/,
      'de zeef op een aantal filtert hem weg — en een keuze draagt geen aantal');
  });
});
