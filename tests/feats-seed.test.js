const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// **De featlijst was een rij namen.** 67 feats en 12 boons, als losse strings:
// een nieuwe DM kreeg 79 namen en mocht voor elk zelf uitzoeken wat hij vraagt
// en wat hij geeft. Sinds 13 dec 2026 komt hij uit een nagelopen campagne
// (`scripts/feats-seed.js`): 241 regels mét prerequisites, benefits, keuzes,
// acties en hun categorie.
const SEED = require('../bronnen/feats-2024.json');
const alle = () => [...(SEED.general || []), ...(SEED.epic || [])];

describe('De meegeleverde featlijst', () => {
  it('draagt structuur, geen namen alleen', () => {
    assert.ok(SEED.general.length > 150, `maar ${SEED.general.length} feats`);
    assert.ok(SEED.epic.length > 20, `maar ${SEED.epic.length} boons`);
    const met = (veld) => alle().filter(f => f && f[veld]).length;
    assert.ok(met('eisen') > 100, `maar ${met('eisen')} feats met prerequisites`);
    assert.ok(met('geeft') > 100, `maar ${met('geeft')} feats met benefits`);
    assert.ok(met('keuze') > 100, `maar ${met('keuze')} feats met een keuze`);
    assert.strictEqual(met('categorie'), alle().length, 'niet elke feat heeft een categorie');
  });

  // Dit bestand komt **niet** langs `kaleProgressie()` — het gaat ongefilterd
  // naar elke campagne. Er hoort dus geen letter boektekst in; de beschrijving
  // komt uit srd-features.json, mét de CC-BY-vermelding.
  // **De tekst gaat nu wél mee** (20 dec 2026), bewust omgezet: het gaat om
  // één tweede DM en niet om brede verspreiding. Het beeld níét — dat is een
  // verwijzing naar een bestand in de beheercampagne, en in een verse campagne
  // zie je er gebroken plaatjes van. Die komen langs de kopieerknop.
  it('draagt zijn teksten, maar geen beeld-ids', () => {
    const metTekst = alle().filter(f => String(f.desc || '').trim());
    assert.ok(metTekst.length > 150,
      `maar ${metTekst.length} feats met tekst — de teksten zijn niet meegeleverd`);
    const beeld = alle().filter(f => f.img || f.imgFocus).map(f => f.name);
    assert.deepStrictEqual(beeld, [], 'een beeld-id wijst in een verse campagne nergens heen');
  });

  it('noemt alleen categorieën en benefitsoorten die de app kent', async () => {
    const { GEEFT_SOORTEN } = await import('../public/js/geeft.js');
    const kent = new Set(GEEFT_SOORTEN.map(s => s.v));
    const onbekend = new Set();
    for (const f of alle()) for (const g of (f.geeft || [])) if (!kent.has(g.soort)) onbekend.add(g.soort);
    assert.deepStrictEqual([...onbekend], [], 'geeft.js kent deze soort niet');

    // De categorie stuurt wát je op een ASI-level mag kiezen (`featLijst` in
    // lib/personage-concept.js), dus een onbekende waarde valt daar stil terug
    // op "general" en komt in een lijst waar hij niet hoort.
    const cats = new Set(alle().map(f => f.categorie));
    for (const c of cats) {
      assert.match(c, /^(General|Origin|Fighting Style|Epic Boon|Dragonmark|Dark Gift)$/,
        `onbekende categorie "${c}"`);
    }
  });

  it('verliest geen naam die de oude lijst had', () => {
    // De oude 79 staan nog in render-progressie.js als vangnet; die lijst is
    // de ondergrens van wat een verse campagne hoort te kennen.
    const rp = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'render-progressie.js'), 'utf8');
    const blok = rp.match(/const _GENERAL_FEATS = \[([\s\S]*?)\];/);
    assert.ok(blok, '_GENERAL_FEATS staat niet meer in render-progressie.js');
    const kaal = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '');
    const heeft = new Set(alle().map(f => kaal(f.name)));
    const mist = [...blok[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(n => !heeft.has(kaal(n)));
    assert.deepStrictEqual(mist, [], 'deze feats kent een verse campagne niet meer');
  });
});

// En de bedrading. `featLijst()` leidde de soort van een feat af uit een kop
// boven zijn tekst ("_General Feat (Prerequisite: Level 4+)_"). Dat was een
// noodgreep, en in Grisburgh draagt **geen enkele** van de 241 feats zo'n kop:
// daar heette dus alles "general". Nu staat de categorie er gewoon op.
describe('De maker leest de categorie van de lijst', () => {
  const pc = require('../lib/personage-concept');

  it('zet een Origin feat niet bij de general feats', () => {
    const prog = { feats: {
      general: [
        { name: 'Alert', categorie: 'Origin' },
        { name: 'Grappler', categorie: 'General' },
        { name: 'Archery', categorie: 'Fighting Style' },
        // Oudere vorm: een kale naam, en een kop in de tekst. Allebei blijven
        // gelezen worden.
        'Lucky',
        { name: 'Musician', desc: '_Origin Feat_\n\nJe speelt.' },
      ],
      epic: [{ name: 'Boon of Speed', categorie: 'Epic Boon' }],
    } };
    const soortVan = (naam) => pc.featLijst(prog).find(f => f.naam === naam)?.soort;
    assert.strictEqual(soortVan('Alert'), 'origin');
    assert.strictEqual(soortVan('Grappler'), 'general');
    assert.strictEqual(soortVan('Archery'), 'fighting');
    assert.strictEqual(soortVan('Lucky'), 'general', 'een kale naam telt als General');
    assert.strictEqual(soortVan('Musician'), 'origin', 'de oude kop wordt niet meer gelezen');
    assert.strictEqual(soortVan('Boon of Speed'), 'boon');
  });
});

// En wat er uiteindelijk bij een verse campagne aankomt.
describe('Een verse campagne krijgt de feats mét hun structuur', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-feats-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, dm;

  function req(method, p, body, cookie) {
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
    dm = (await req('POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    assert.ok(dm);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('levert de lijst compleet, mét tekst', async () => {
    const r = await req('GET', '/api/bron/feats-2024?campagne=veerhuis', null, dm);
    assert.strictEqual(r.status, 200);
    assert.ok((r.body.general || []).length > 150, 'de lijst komt niet binnen');
    const athlete = r.body.general.find(f => f.name === 'Athlete');
    assert.ok(athlete, 'Athlete komt niet mee');
    assert.ok((athlete.eisen || []).length, 'zonder zijn prerequisites');
    assert.ok((athlete.geeft || []).length, 'zonder zijn benefits');
    // De tekst gaat sinds 20 dec 2026 mee — bewust omgezet, zie de toets
    // hierboven. Een feat zonder beschrijving is voor een tweede DM een naam
    // zonder inhoud.
    assert.ok(String(athlete.desc || '').trim().length > 40, 'zonder zijn beschrijving');
  });
});
