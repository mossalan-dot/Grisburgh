// **Hoeveel keer, en wanneer komt het terug?**
//
// Een teller is zelden een kaal getal. Geteld over 1970 featureteksten: 85×
// "equal to your <Ability> modifier", 77× "equal to your Proficiency Bonus",
// 25× je level, 12× de helft daarvan — tegenover 54× een vast aantal. Een
// getal laten intikken levert dus bij de meeste features een waarde op die bij
// het volgende level niet meer klopt.
//
// En het gat dat alleen bij het meten opviel: de bolletjes op het
// spelerstabblad bestonden al, maar **geen enkele rust vulde ze bij**. Je moest
// ze met de hand uitvinken, en dat vergeet je.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

describe('Hoeveel keer', () => {
  let G;
  before(async () => { G = await import('../public/js/geeft.js'); });

  it('rekent de vijf vormen uit tegen een echt blad', () => {
    const p = { level: 9, cha: 18 };
    assert.equal(G.usesUit({ bedrag: '2' }, p), 2);
    assert.equal(G.usesUit({ formule: 'pb' }, p), 4, 'PB is +4 op level 9');
    assert.equal(G.usesUit({ formule: 'level' }, p), 9);
    assert.equal(G.usesUit({ formule: 'halflevel' }, p), 4, 'naar beneden afgerond');
    assert.equal(G.usesUit({ formule: 'mod', ab: 'cha' }, p), 4, 'Charisma 18 is +4');
  });

  it('volgt de PB-ladder van de PHB', () => {
    assert.deepEqual([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(G.pbVanLevel),
                     [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
  });

  it('geeft nooit nul bolletjes', () => {
    // De PHB zegt het overal expliciet ("a minimum of once"), en een teller van
    // nul is sowieso geen teller.
    assert.equal(G.usesUit({ formule: 'mod', ab: 'cha' }, { level: 1, cha: 6 }), 1,
      'een negatieve modifier levert een lege rij bolletjes');
    assert.equal(G.usesUit({ bedrag: '0' }, { level: 1 }), 1);
    assert.equal(G.usesUit({}, {}), 1);
  });

  it('schrijft een getal met een maalteken en een formule met "keer"', () => {
    assert.equal(G.usesTekst({ bedrag: '2' }), '2×');
    assert.equal(G.usesTekst({ formule: 'pb' }), 'je Proficiency Bonus keer');
    assert.equal(G.usesTekst({ formule: 'mod', ab: 'cha' }), 'je Charisma modifier keer');
    assert.match(G.deelTekst({ soort: 'bron', naam: 'Cunning Diversion', formule: 'pb', terug: 'lang' }),
                 /^Cunning Diversion \(je Proficiency Bonus keer, terug bij een lange rust\)$/);
  });

  it('kent de vijf vormen en niet meer', () => {
    assert.deepEqual(G.USES_FORMULES.map(o => o.v), ['', 'pb', 'level', 'halflevel', 'mod']);
  });
});

const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-tracker-${Date.now()}-${Math.random().toString(36).slice(2)}`);

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url  = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname, headers: {} };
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

describe('Een rust vult de bolletjes bij', () => {
  let server, io, dm, speler;
  const lees = () => JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'dm-state.json'), 'utf8'));
  const standVan = (naam) => (lees().playerTrackers[speler] || []).find(t => t.name === naam)?.current;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    speler = (await req(server, 'POST', '/api/entities/personages',
      { name: 'Tellertje', subtype: 'speler', data: { groep: 'groep1' } }, dm)).body.id;
  });

  after(async () => {
    io?.close?.();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
    delete process.env.GRISBURGH_DATA_DIR;
  });

  async function zet(naam, terug, gebruikt) {
    const t = (await req(server, 'POST', `/api/player-trackers/${speler}`,
      { name: naam, max: 3, terug, bron: 'Arcane Infiltrator' }, dm)).body;
    await req(server, 'PATCH', `/api/player-trackers/${speler}/${t.id}`, { current: gebruikt }, dm);
    return t;
  }

  it('bewaart wanneer hij terugkomt, en waar hij vandaan komt', async () => {
    const t = await zet('Cunning Diversion', 'lang', 2);
    const bewaard = (lees().playerTrackers[speler] || []).find(x => x.id === t.id);
    assert.equal(bewaard.terug, 'lang');
    assert.equal(bewaard.bron, 'Arcane Infiltrator');
  });

  it('weigert een moment dat niet bestaat', async () => {
    const t = (await req(server, 'POST', `/api/player-trackers/${speler}`,
      { name: 'Raar', max: 2, terug: 'ooit' }, dm)).body;
    const bewaard = (lees().playerTrackers[speler] || []).find(x => x.id === t.id);
    assert.ok(!('terug' in bewaard), 'een onbekend moment wordt stil bewaard');
  });

  it('vult bij een korte rust alleen de korte bij', async () => {
    await zet('Kort', 'kort', 3);
    await zet('Lang', 'lang', 3);
    const r = await req(server, 'POST', '/api/party/short-rest', { locatie: 'veld' }, dm);
    assert.equal(standVan('Kort'), 0, 'een korte teller komt niet terug bij een korte rust');
    assert.equal(standVan('Lang'), 3, 'een lange teller komt te vroeg terug');
    assert.ok((r.body.trackers || []).some(t => t.naam === 'Kort'), 'de rust meldt niet wat er bijgevuld is');
  });

  it('vult bij een lange rust ook de korte bij', async () => {
    await zet('Kort2', 'kort', 2);
    await zet('Lang2', 'lang', 2);
    await zet('Dag2', 'dag', 2);
    await req(server, 'POST', '/api/party/long-rest', { locatie: 'veld' }, dm);
    for (const n of ['Kort2', 'Lang2', 'Dag2']) assert.equal(standVan(n), 0, `${n} is niet bijgevuld`);
  });

  it('laat een teller zonder moment met rust', async () => {
    await zet('Onbekend', '', 2);
    await req(server, 'POST', '/api/party/long-rest', { locatie: 'veld' }, dm);
    assert.equal(standVan('Onbekend'), 2,
      'een teller waarvan we de regel niet kennen wordt stil leeggemaakt');
  });

  it('meldt in het rustoverzicht wat er weer vol is', async () => {
    await zet('Gemeld', 'lang', 1);
    const r = await req(server, 'POST', '/api/party/long-rest', { locatie: 'veld' }, dm);
    const regels = (r.body.gebeurtenissen || []).map(x => x.tekst).join(' | ');
    assert.match(regels, /Gemeld is weer vol/,
      'de speler leest niet dat zijn bolletjes terug zijn');
  });
});
