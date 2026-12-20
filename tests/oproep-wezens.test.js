const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// **Wat je kunt oproepen is voortaan de standaard.**
// Een verse campagne begon met een leeg bestiarium, en daarmee met een
// oproepvenster dat van elke spirit en elke companion zei dat zijn statblok
// onbekend was — juist bij de groep waar de cijfers geen cijfers zijn maar
// formules ("11 + the spell's level"), en dus precies wat de speler in het
// venster moet overnemen.
//
// `bronnen/oproep-wezens.json` draagt die cijfers. Twee grenzen horen erbij, en
// allebei worden ze hier getoetst: geen tekst uit een boek (traits, actions),
// en geen tweede kopie van de koppeling — wélke spreuk wie oproept staat in
// `metgezellen.json`, en twee bronnen voor één relatie lopen uiteen.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-oproep-${Date.now()}-${Math.random().toString(36).slice(2)}`);
const W = path.join(__dirname, '..');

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

const kaal = (n) => String(n || '').toLowerCase()
  .replace(/\bgrey\b/g, 'gray').replace(/[^a-z0-9]+/g, '');
const lees = (p) => JSON.parse(fs.readFileSync(path.join(W, p), 'utf8'));

describe('De cijfers van wat je oproept', () => {
  const bron = lees('bronnen/oproep-wezens.json');
  const wezens = bron.wezens || [];

  it('draagt de spirits en de companions', () => {
    assert.ok(wezens.length >= 15, `maar ${wezens.length} wezens`);
    for (const n of ['Aberrant Spirit', 'Steel Defender', 'Beast of the Land']) {
      assert.ok(wezens.some(w => w.name === n), `${n} ontbreekt`);
    }
  });

  it('geeft elk van hen een AC- of HP-regel om in te vullen', () => {
    const leeg = wezens.filter(w => !String(w.statblock?.ac || '').trim()
                                 && !String(w.statblock?.hp || '').trim());
    assert.deepStrictEqual(leeg.map(w => w.name), [],
      'deze wezens dragen geen cijfers, en dan voegt de bron niets toe');
  });

  it('bevat geen tekst uit een boek', () => {
    const plat = JSON.stringify(bron);
    for (const veld of ['traits', 'actions', 'bonusActions', 'reactions', 'legendaryActions']) {
      assert.ok(!plat.includes(`"${veld}"`), `${veld} staat erin, en dat is boektekst`);
    }
    // En niets dat als een zin leest: een statblokveld is een getal, een
    // formule of een opsomming — geen beschrijving.
    const lang = [];
    for (const w of wezens) {
      for (const [k, v] of Object.entries(w.statblock || {})) {
        if (String(v).length > 160) lang.push(`${w.name}.${k}`);
      }
    }
    assert.deepStrictEqual(lang, [], 'deze velden zijn te lang voor een getal of formule');
  });

  it('legt de koppeling niet nóg een keer', () => {
    // `metgezellen.json` zegt wélke spreuk of feature een wezen neerzet, en
    // `_oproepRelatie()` is de enige plek die die relatie legt.
    assert.ok(!JSON.stringify(bron).includes('"oproep"'),
      'de koppeling staat er dubbel in');
    assert.ok(!wezens.some(w => w.geeft || w.soort),
      'een wezen draagt hier zijn eigen bron, en dat hoort in metgezellen.json');
  });

  it('zet niets neer wat metgezellen.json niet kent', () => {
    const bekend = new Set();
    for (const c of (lees('bronnen/metgezellen.json').metgezellen || [])) {
      bekend.add(kaal(c.naam));
      for (const v of (c.vormen || [])) bekend.add(kaal(v));
    }
    const wees = wezens.filter(w => !bekend.has(kaal(w.name)));
    assert.deepStrictEqual(wees.map(w => w.name), [],
      'deze wezens worden door niets opgeroepen');
  });

  it('herhaalt de SRD niet', () => {
    const srd = (() => { const d = lees('bronnen/srd-monsters.json'); return d.monsters || d; })();
    const inSrd = new Set(srd.map(m => kaal(m.name)));
    const dubbel = wezens.filter(w => inSrd.has(kaal(w.name)));
    assert.deepStrictEqual(dubbel.map(w => w.name), [],
      'deze staan al compleet in srd-monsters.json; twee kopieën lopen uiteen');
  });
});

// **En de bedrading.** Een bron die klopt zegt niets over wie hem leest — dat
// is nu drie keer de les geweest. Dus een échte campagne, een echt verzoek.
describe('Een verse campagne kent de cijfers ook', () => {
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

  // **Het bestiarium is niet meer leeg** (20 dec 2026). Deze toets eiste dat
  // wél: een verse campagne begon zonder wezens, en dit bestand bewees dat de
  // cijfers dan tóch in het oproepvenster kwamen. Sindsdien krijgt een nieuwe
  // campagne de 52 oproepbare wezens bij het aanmaken mee — gevraagd, want een
  // aparte knop is er een te veel. De vraag is dus omgedraaid: staan ze er, en
  // dragen ze hun cijfers?
  it('krijgt de oproepbare wezens meteen mee', () => {
    const m = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'monsters.json'), 'utf8'));
    const l = m.monsters || [];
    assert.ok(l.length >= 50, `maar ${l.length} wezens in een verse campagne`);
    assert.ok(l.every(x => (x.oproep || []).length), 'een wezen zonder herkomst hoort hier niet');
    const metCijfers = l.filter(x => Object.keys(x.statblock || {}).length);
    assert.ok(metCijfers.length >= 45, `maar ${metCijfers.length} met cijfers`);
    const spirit = l.find(x => x.name === 'Aberrant Spirit');
    assert.ok(spirit, 'de Aberrant Spirit komt niet mee');
    assert.match(String(spirit.statblock?.ac || ''), /spell/i, 'zonder zijn AC-formule');
    // En geen boektekst: die staat in Tasha's.
    for (const veld of ['traits', 'actions']) {
      assert.ok(!String(spirit.statblock?.[veld] || '').trim(), `${veld} is meegeleverd`);
    }
  });

  it('levert de bron compleet uit, ook buiten de beheercampagne', async () => {
    const r = await req(server, 'GET', '/api/bron/oproep-wezens?campagne=veerhuis', null, dm);
    assert.strictEqual(r.status, 200, 'de bron staat niet op de lijst in lib/bronnen.js');
    assert.ok((r.body.wezens || []).length >= 15, 'hij komt kaal binnen');
  });

  it('zet het statblok van een spirit in het oproepvenster', async () => {
    // De DM ziet het hele aanbod; daarin hangt `statblok` aan `_wezenOpNaam`,
    // en dát is de plek die zonder deze bron niets vond.
    const r = await req(server, 'GET', '/api/characters/geen-personage/summons?campagne=veerhuis', null, dm);
    assert.strictEqual(r.status, 200);
    const spirit = (r.body.aanbod || []).find(a => a.bronNaam === 'Aberrant Spirit');
    assert.ok(spirit, 'de Aberrant Spirit staat niet in het aanbod');
    assert.ok(spirit.statblok, 'hij komt zonder statblok binnen — precies de melding');
    assert.match(String(spirit.statblok.ac), /spell/i, `AC is "${spirit.statblok.ac}"`);
    // En de formulezin, want dáár leest de speler waarom het vakje leeg is.
    assert.match(String(spirit.formuleZin || ''), /AC .*spell/i, 'geen formulezin');
  });

  it('weet nu ook dát hij hem kent', async () => {
    const r = await req(server, 'GET', '/api/characters/geen-personage/summons?campagne=veerhuis', null, dm);
    const spirits = (r.body.aanbod || []).filter(a => /Spirit$/.test(a.bronNaam));
    assert.ok(spirits.length >= 8, `maar ${spirits.length} spirits`);
    const onbekend = spirits.filter(a => !a.statblok);
    assert.deepStrictEqual(onbekend.map(a => a.bronNaam), [],
      'deze spirits zeggen nog steeds dat hun statblok onbekend is');
  });
});
