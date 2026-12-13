const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// **De speciessectie van de seed komt uit een nagelopen campagne.**
// Hij had dertien species met eenenvijftig features en nul benefits; sinds
// 13 dec 2026 zijn het er negenenvijftig met benefits, keuzes en acties erop —
// opgehaald met `scripts/species-seed.js`. Drie dingen moeten daarbij blijven
// kloppen, en alle drie falen ze stil.
const SEED = require('../bronnen/class-progression.json');
const SRD  = require('../bronnen/srd-features.json');

// Wat er aan tekst in dit bestand stond vóórdat de afspraak "namen en getallen"
// gold: zeven species uit 5etools (zie de kop van scripts/srd-2024/merge-srd.js).
// Die blijven staan — dit vult aan en haalt niets weg — maar de lijst mag niet
// groeien. Komt er een regel bij, dan is er brontekst in de seed gezet.
const OUDE_TEKST = new Set([
  'Dragonborn|Breath Weapon', 'Dragonborn|Damage Resistance',
  'Aasimar|Celestial Resistance', 'Aasimar|Healing Hands', 'Aasimar|Light Bearer',
  'Aasimar|Celestial Revelation',
  'Aarakocra|Talons', 'Aarakocra|Flight', 'Aarakocra|Wind Caller',
  'Tabaxi|Darkvision', "Tabaxi|Cat's Claws", "Tabaxi|Cat's Talents", 'Tabaxi|Feline Agility',
  'Half-Elf|Darkvision', 'Half-Elf|Skill Versatility',
]);

// Elke feature in de sectie, met de sleutel die hem uniek maakt — species of
// species/variant, want twee species hebben allebei een Darkvision.
function* features() {
  for (const [soort, def] of Object.entries(SEED.species || {})) {
    for (const arr of Object.values(def.levels || {})) for (const f of (arr || [])) yield [soort, f];
    for (const [vn, vd] of Object.entries(def.varianten || {}))
      for (const arr of Object.values(vd.levels || {})) for (const f of (arr || [])) yield [`${soort}/${vn}`, f];
  }
}

function req(server, method, p, body, cookie) {
  return new Promise((resolve, reject) => {
    const url = new URL(p, `http://localhost:${server.address().port}`);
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
        let b; try { b = JSON.parse(data); } catch { b = data; }
        resolve({ status: res.statusCode, body: b, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

describe('De speciessectie van de seed', () => {
  it('draagt geen beeld-ids', () => {
    // Een `img` is een verwijzing naar een bestand in de campagne waar hij
    // vandaan komt. In een verse campagne wijst hij nergens heen, en dan staan
    // er 274 gebroken plaatjes in het Heldenboek. De platen komen langs de knop
    // *Heldenboek-beelden meeleveren* (`POST /bron/heldenboekbeelden`), die de
    // bestanden kopiëert én de verwijzing zelf op de regel schrijft.
    const met = [...features()].filter(([, f]) => f.img || f.imgFocus).map(([w, f]) => `${w}|${f.name}`);
    assert.deepStrictEqual(met, [], 'deze regels dragen een beeld-id dat elders nergens bestaat');
  });

  it('zet er geen brontekst bij die de SRD niet heeft', () => {
    // De SRD 5.2 staat onder CC BY 4.0 en mag mee; de rest is tekst uit een
    // boek en hoort niet in een meegeleverd bestand — daar staat de verwijzing
    // naar buiten voor in de plaats (`window.app.bronLink`).
    const srdTeksten = new Set(Object.values(SRD));
    const vreemd = [...features()]
      .filter(([, f]) => f.desc && !srdTeksten.has(f.desc))
      .map(([waar, f]) => `${waar}|${f.name}`)
      .filter(s => !OUDE_TEKST.has(s));
    assert.deepStrictEqual(vreemd, [], 'hier staat brontekst die niet onder de SRD valt');
  });

  it('noemt alleen benefits die de app kent — en die een opslagbeurt overleven', async () => {
    // Twee lijsten moeten dit woord kennen: `GEEFT_SOORTEN` in geeft.js (anders
    // tekent de editor de rij niet) en `_GEEFT_SOORTEN` in routes/api.js (anders
    // gooit de eerste opslagbeurt van de DM de benefit stilzwijgend weg).
    const { GEEFT_SOORTEN } = await import('../public/js/geeft.js');
    const kent = new Set(GEEFT_SOORTEN.map(s => s.v));
    const api = fs.readFileSync(path.join(__dirname, '..', 'routes', 'api.js'), 'utf8');
    const blok = api.match(/const _GEEFT_SOORTEN = \[([^\]]+)\]/);
    assert.ok(blok, '_GEEFT_SOORTEN staat niet meer in routes/api.js');
    const bewaart = new Set([...blok[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]));

    const onbekend = new Set(), nietBewaard = new Set();
    let aantal = 0;
    for (const [, f] of features()) for (const g of (f.geeft || [])) {
      aantal++;
      if (!kent.has(g.soort)) onbekend.add(g.soort);
      if (!bewaart.has(g.soort)) nietBewaard.add(g.soort);
    }
    assert.ok(aantal > 300, `de seed hoort benefits te dragen, geteld: ${aantal}`);
    assert.deepStrictEqual([...onbekend], [], 'geeft.js kent deze soort niet');
    assert.deepStrictEqual([...nietBewaard], [], 'de opslagroute gooit deze soort weg');
  });
});

// En de bedrading: wat in het bestand staat moet ook bij een verse campagne
// aankomen. `kaleProgressie()` knipt de tekst eraf — als dat ook de benefits
// raakte, stond hier een seed die nergens landt. Les van de vorige drie keer:
// toets een regel én zijn bedrading.
describe('Een verse campagne krijgt de species mét hun benefits', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-species-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, dm;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));
    storage.createCampaign('veerhuis', { appTitle: 'Het Veerhuis' });
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'dm-state.json'),
      JSON.stringify({ dmPassword: 'veerhuis-dm', groups: {} }, null, 2));
    dm = (await req(server, 'POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    assert.ok(dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('levert de hele lijst, met benefits en zonder brontekst', async () => {
    const r = await req(server, 'GET', '/api/progression?campagne=veerhuis', null, dm);
    assert.strictEqual(r.status, 200);
    const sp = r.body.species || {};
    assert.ok(Object.keys(sp).length >= 50, `verwacht de volle lijst, kreeg ${Object.keys(sp).length}`);

    // Een species dat er vóór deze ronde niet was, mét een benefit die een
    // getal draagt: dat is precies wat een nieuwe DM anders zelf moest intikken.
    const bite = (sp.Dhampir?.levels?.['1'] || []).find(f => f.name === 'Vampiric Bite');
    assert.ok(bite, 'Dhampir komt mee');
    assert.ok((bite.geeft || []).some(g => g.soort === 'worp' && g.worp === '1d4' && g.plus === 'mod'),
      'en zijn schadeworp met de modifier erbij');
    assert.ok(!bite.desc, 'maar niet de tekst uit het boek');
    assert.ok(!bite.img, 'en geen beeld-id');
  });
});
