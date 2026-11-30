// **Wat verdwijnt er, en wie beslist dat?**
//
// Tot nu ruimde de app stil op: `_summonsOpruimen` haalde bij een lange rust en
// bij het einde van een gevecht weg wat volgens zijn naslagkaart weg moest.
// Dat veld is in Grisburgh **nul keer van de 25** ingevuld, dus er gebeurde in
// de praktijk niets — en zodra het wél ingevuld was, verdween er iets zonder
// dat iemand het zag.
//
// Nu één lijst voor beide soorten (summons én opgeroepen voorwerpen), met per
// regel de **reden** en of de app het **zeker** weet. Zeker = voorgevinkt; niet
// zeker = een vraag, want buiten een gevecht heeft de app geen klok. De DM tikt
// af, en pas dan verdwijnt het.
const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-verval-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const CAMP = () => path.join(DATA_DIR, 'campaigns', 'grisburgh');

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url  = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: {} };
    if (body) {
      const json = JSON.stringify(body);
      opts.headers['Content-Type'] = 'application/json';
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

describe('Wat verdwijnt er aan het eind', () => {
  let server, io, dm, speler, gid = 'groep1';

  const lees = (f) => JSON.parse(fs.readFileSync(path.join(CAMP(), f), 'utf8'));
  const schrijf = (f, d) => fs.writeFileSync(path.join(CAMP(), f), JSON.stringify(d, null, 2));

  // De vervalstand met de hand zetten: zo staat elke toets op één duidelijk
  // geval in plaats van op de uitkomst van een eerdere toets.
  function zetVervalt(regels) {
    const d = lees('dm-state.json');
    d.groups[gid].itemVervalt = { [speler]: regels };
    schrijf('dm-state.json', d);
  }

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    speler = (await req(server, 'POST', '/api/entities/personages',
      { name: 'Wachter', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
    await req(server, 'POST', '/api/entities/voorwerpen',
      { name: 'Shadow Blade', data: { uitSpreuk: 'shadow-blade' } }, dm);
    await req(server, 'POST', '/api/entities/voorwerpen',
      { name: 'Goodberry', data: { uitSpreuk: 'goodberry', gebruik: 'stapelbaar' } }, dm);
  });

  after(async () => {
    io?.close?.();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    delete process.env.GRISBURGH_DATA_DIR;
  });

  const kaartId = async (naam) => {
    const l = (await req(server, 'GET', '/api/entities/voorwerpen', null, dm)).body;
    return (l.entities || l).find(v => v.name === naam)?.id;
  };

  // ── De rondeteller ───────────────────────────────────────────────────────
  it('telt per nieuwe ronde één omlaag, en nooit onder nul', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 2, concentratie: true, tot: 'rondes', maat: '10 rondes' } });
    await req(server, 'PUT', '/api/combat', { active: true, round: 1, combatants: [] }, dm);
    const rondes = () => lees('dm-state.json').groups[gid].itemVervalt[speler][id].rondes;
    assert.equal(rondes(), 2, 'de teller liep al voordat er een ronde omging');
    await req(server, 'PUT', '/api/combat', { active: true, round: 2 }, dm);
    assert.equal(rondes(), 1);
    await req(server, 'PUT', '/api/combat', { active: true, round: 3 }, dm);
    assert.equal(rondes(), 0);
    await req(server, 'PUT', '/api/combat', { active: true, round: 4 }, dm);
    assert.equal(rondes(), 0, 'de teller gaat onder nul');
  });

  it('telt niet bij dezelfde ronde, en niet buiten een gevecht', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 5, tot: 'rondes' } });
    await req(server, 'PUT', '/api/combat', { active: true, round: 7, combatants: [] }, dm);
    const rondes = () => lees('dm-state.json').groups[gid].itemVervalt[speler][id].rondes;
    const na = rondes();
    await req(server, 'PUT', '/api/combat', { active: true, round: 7 }, dm);
    assert.equal(rondes(), na, 'dezelfde ronde tikt toch');
    await req(server, 'PUT', '/api/combat', { active: false, round: 8 }, dm);
    assert.equal(rondes(), na, 'buiten een gevecht tikt de teller — daar is geen klok');
  });

  // ── De lijst ─────────────────────────────────────────────────────────────
  it('weet het zeker als de rondes om zijn', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 0, concentratie: true, tot: 'rondes' } });
    const r = await req(server, 'GET', '/api/oproep/verval?wanneer=gevecht', null, dm);
    const regel = r.body.vervalt.find(x => x.id === id);
    assert.ok(regel, 'de regel staat niet in de lijst');
    assert.equal(regel.zeker, true);
    assert.match(regel.reden, /rondes zijn om/);
    assert.equal(regel.speler, 'Wachter', 'de lijst noemt niet van wie het is');
  });

  it('vraagt het na bij Concentration, en zegt hoeveel rondes er nog zijn', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 4, concentratie: true, tot: 'rondes' } });
    let r = await req(server, 'GET', '/api/oproep/verval?wanneer=gevecht', null, dm);
    let regel = r.body.vervalt.find(x => x.id === id);
    assert.equal(regel.zeker, false, 'Concentration is niet iets wat de app kan weten');
    assert.match(regel.reden, /Concentration/);

    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 4, concentratie: false, tot: 'rondes' } });
    r = await req(server, 'GET', '/api/oproep/verval?wanneer=gevecht', null, dm);
    regel = r.body.vervalt.find(x => x.id === id);
    assert.match(regel.reden, /nog 4 rondes/);
    assert.equal(regel.zeker, false);
  });

  it('weet het zeker bij een rust die langer duurt dan het ding', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 10, tot: 'rondes', maat: '1 min (10 rondes)' } });
    for (const [wanneer, zeker] of [['rust-kort', true], ['rust-lang', true]]) {
      const r = await req(server, 'GET', `/api/oproep/verval?wanneer=${wanneer}`, null, dm);
      assert.equal(r.body.vervalt.find(x => x.id === id)?.zeker, zeker, `${wanneer} zegt het verkeerd`);
    }
  });

  // Een rust eindigt je Concentration toch, dus die bijzin hoort niet in de
  // reden: "1 min (10 rondes), en zolang je Concentration houdt is korter dan
  // de rust" is geen zin.
  it('laat de Concentration-bijzin uit de rustreden', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 10, concentratie: true, tot: 'rondes',
                         maat: '1 min (10 rondes), en zolang je Concentration houdt' } });
    const r = await req(server, 'GET', '/api/oproep/verval?wanneer=rust-lang', null, dm);
    const reden = r.body.vervalt.find(x => x.id === id)?.reden;
    assert.equal(reden, '1 min (10 rondes) is korter dan de rust');
  });

  it('zegt eerlijk dat hij het niet weet bij 24 uur', async () => {
    const id = await kaartId('Goodberry');
    // 24 uur = 14400 rondes; een lange rust is 4800.
    zetVervalt({ [id]: { uitSpreuk: 'goodberry', rondes: 14400, tot: 'rondes', maat: '1 dag' } });
    const r = await req(server, 'GET', '/api/oproep/verval?wanneer=rust-lang', null, dm);
    const regel = r.body.vervalt.find(x => x.id === id);
    assert.equal(regel.zeker, false);
    assert.match(regel.reden, /hoeveel tijd er omging weet ik niet/);
  });

  it('laat blijvend en "tot opheffing" met rust', async () => {
    const id = await kaartId('Goodberry');
    for (const tot of ['altijd', 'opheffing']) {
      zetVervalt({ [id]: { uitSpreuk: 'goodberry', rondes: null, tot } });
      const r = await req(server, 'GET', '/api/oproep/verval?wanneer=rust-lang', null, dm);
      assert.ok(!r.body.vervalt.some(x => x.id === id), `${tot} komt toch in de rustvraag`);
    }
  });

  it('weigert een moment dat niet bestaat', async () => {
    const r = await req(server, 'GET', '/api/oproep/verval?wanneer=ooit', null, dm);
    assert.equal(r.status, 400);
  });

  // ── Doorvoeren ───────────────────────────────────────────────────────────
  it('haalt alleen weg wat is aangetikt, en neemt het bezit mee', async () => {
    const id = await kaartId('Shadow Blade');
    const ander = await kaartId('Goodberry');
    const d = lees('dm-state.json');
    d.groups[gid].itemVervalt = { [speler]: {
      [id]:    { uitSpreuk: 'shadow-blade', rondes: 0, tot: 'rondes' },
      [ander]: { uitSpreuk: 'goodberry', rondes: 0, tot: 'rondes' },
    } };
    d.groups[gid].itemOwners = { [id]: { characterId: speler, playerName: 'Wachter' },
                                 [ander]: [{ characterId: speler, playerName: 'Wachter', qty: 10 }] };
    d.groups[gid].itemCharges = { [speler]: { [id]: 3 } };
    schrijf('dm-state.json', d);

    const r = await req(server, 'POST', '/api/oproep/verval',
      { regels: [{ soort: 'voorwerp', charId: speler, id, naam: 'Shadow Blade' }] }, dm);
    assert.equal(r.status, 200);
    assert.equal(r.body.weg.length, 1);
    const g = lees('dm-state.json').groups[gid];
    assert.ok(!(id in (g.itemVervalt[speler] || {})), 'de einddatum blijft staan');
    assert.ok(!(id in (g.itemOwners || {})), 'het bezit blijft staan — dan houdt hij een ding dat weg is');
    assert.ok(!(id in (g.itemCharges[speler] || {})), 'de charges blijven staan');
    assert.ok(ander in g.itemVervalt[speler], 'wat niet aangetikt was is óók weg');
    assert.ok(ander in g.itemOwners, 'het andere bezit is weg');
  });

  it('haalt bij een stapel de hele stapel weg', async () => {
    const ander = await kaartId('Goodberry');
    const d = lees('dm-state.json');
    d.groups[gid].itemOwners = { [ander]: [{ characterId: speler, playerName: 'Wachter', qty: 10 }] };
    d.groups[gid].itemVervalt = { [speler]: { [ander]: { uitSpreuk: 'goodberry', rondes: 0, tot: 'rondes' } } };
    schrijf('dm-state.json', d);
    await req(server, 'POST', '/api/oproep/verval',
      { regels: [{ soort: 'voorwerp', charId: speler, id: ander, naam: 'Goodberry' }] }, dm);
    const g = lees('dm-state.json').groups[gid];
    assert.ok(!(ander in (g.itemOwners || {})),
      'er blijft een deel van de stapel liggen — wat je opriep verdwijnt in één keer');
  });

  it('doet niets bij een regel die nergens naar wijst', async () => {
    const r = await req(server, 'POST', '/api/oproep/verval',
      { regels: [{ soort: 'voorwerp', charId: speler, id: 'bestaat-niet' }] }, dm);
    assert.equal(r.status, 200);
    assert.deepEqual(r.body.weg, []);
  });

  it('vraagt om regels', async () => {
    assert.equal((await req(server, 'POST', '/api/oproep/verval', {}, dm)).status, 400);
  });

  // ── De drie momenten geven hun lijst zelf mee ────────────────────────────
  it('geeft de lijst mee bij het einde van een gevecht, zonder iets te wissen', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 0, tot: 'rondes' } });
    await req(server, 'PUT', '/api/combat', { active: true, round: 1, combatants: [] }, dm);
    const r = await req(server, 'DELETE', '/api/combat', null, dm);
    assert.ok(Array.isArray(r.body.vervalt), 'het einde van een gevecht geeft geen lijst mee');
    assert.ok(r.body.vervalt.some(x => x.id === id));
    assert.ok(id in lees('dm-state.json').groups[gid].itemVervalt[speler],
      'het gevecht ruimde het stil op — precies wat we niet willen');
  });

  it('geeft de lijst mee bij een korte rust, die er eerder geen moment had', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 10, tot: 'rondes', maat: '1 min (10 rondes)' } });
    const r = await req(server, 'POST', '/api/party/short-rest', { locatie: 'veld' }, dm);
    assert.ok(Array.isArray(r.body.vervalt), 'de korte rust vraagt nog niets');
    assert.equal(r.body.vervalt.find(x => x.id === id)?.zeker, true);
  });

  it('geeft de lijst mee bij een lange rust, en zet hem in het rustoverzicht', async () => {
    const id = await kaartId('Shadow Blade');
    zetVervalt({ [id]: { uitSpreuk: 'shadow-blade', rondes: 10, tot: 'rondes', maat: '1 min (10 rondes)' } });
    const r = await req(server, 'POST', '/api/party/long-rest', { locatie: 'veld' }, dm);
    assert.ok(r.body.vervalt.some(x => x.id === id), 'de lange rust geeft geen lijst mee');
    const regels = (r.body.gebeurtenissen || []).map(x => x.tekst).join(' | ');
    assert.match(regels, /Shadow Blade/,
      'de speler leest het niet in het rustoverzicht — dan ontdekt hij het doordat zijn boedel leeg is');
  });
});
