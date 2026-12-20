const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// **De beschrijvingen worden niet meegeleverd, maar wel gekopieerd.**
// De platen in het Heldenboek zijn eigen werk en zitten in de seed-knop; een
// beschrijving is tekst uit een boek en hoort niet in `bronnen/` — dat bestand
// staat in git en gaat naar elke campagne op deze server. Maar één DM die
// dezelfde boeken heeft is niet "elke campagne", dus: de app levert het niet
// mee en kopieert het op verzoek, één keer, per campagne.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-hbt-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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

// Bewust Dhampir · Vampiric Bite: dat is een species dat pas met de nagelopen
// sectie in de seed kwam, en zijn feature draagt daar géén tekst (anders dan
// Aarakocra · Flight, een van de vijftien die er van vóór de afspraak in staan).
const BOEKTEKST = 'Bijt je toe, dan doe je 1d4 Piercing-schade plus je Constitution-modifier.';
const HOUDERTEKST = 'Dhampirs zijn levende mensen met de kracht van een vampier en diens honger.';

describe('Heldenboek-teksten overnemen', () => {
  let server, io, storage, beheerder, tweede;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));

    // De beheercampagne heeft een eigen progressie mét tekst — zoals Grisburgh.
    const prog = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bronnen', 'class-progression.json'), 'utf8'));
    const beet = (prog.species.Dhampir.levels['1'] || []).find(f => f.name === 'Vampiric Bite');
    assert.ok(beet, 'de seed heeft Dhampir · Vampiric Bite niet meer');
    beet.desc = BOEKTEKST;
    prog.species.Dhampir.desc = HOUDERTEKST;
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'grisburgh', 'progression.json'), JSON.stringify(prog));

    storage.createCampaign('veerhuis', { appTitle: 'Het Veerhuis' });
    // **Een campagne mét een eigen progressie zonder teksten.**
    //
    // Hier stond: de tweede campagne draait op de kale seed. Dat werkte zolang
    // de seed geen teksten droeg — maar sinds 20 dec 2026 draagt hij ze wél
    // (bewust omgezet: het gaat om één tweede DM), dus een verse campagne
    // heeft geen gat meer en valt deze knop vanzelf weg.
    //
    // Waar hij nog vóór is: een campagne die zijn progressie zelf al een keer
    // bewaarde en daardoor losgekoppeld raakte van latere aanvullingen. Dat is
    // de stand die deze toetsen nu nabouwen.
    const zonder = JSON.parse(JSON.stringify(prog));
    for (const groep of ['classes', 'species', 'backgrounds']) {
      for (const def of Object.values(zonder[groep] || {})) {
        delete def.desc;
        for (const l of Object.values(def.levels || {})) for (const f of (l || [])) f.desc = '';
        for (const sd of Object.values(def.subclasses || {})) {
          for (const l of Object.values(sd.levels || {})) for (const f of (l || [])) f.desc = '';
        }
      }
    }
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'progression.json'), JSON.stringify(zonder));
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'dm-state.json'),
      JSON.stringify({ dmPassword: 'veerhuis-dm', groups: {} }, null, 2));
    beheerder = (await req(server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    tweede    = (await req(server, 'POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    assert.ok(beheerder && tweede);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  const beet = async () => {
    const r = await req(server, 'GET', '/api/progression?campagne=veerhuis', null, tweede);
    return (r.body.species?.Dhampir?.levels?.['1'] || []).find(f => f.name === 'Vampiric Bite');
  };

  it('laat de tekst eerst weg', async () => {
    const f = await beet();
    assert.ok(f, 'Dhampir · Vampiric Bite komt niet mee');
    assert.ok(!f.desc, 'de boektekst staat er al zonder dat erom gevraagd is');
  });

  it('zegt hoeveel er te halen is, en in de bron zelf niets', async () => {
    const st = await req(server, 'GET', '/api/bron/heldenboekteksten?campagne=veerhuis', null, tweede);
    assert.strictEqual(st.status, 200);
    assert.ok(st.body.beschikbaar >= 2, `verwacht werk, kreeg ${st.body.beschikbaar}`);
    assert.ok(st.body.features >= 1 && st.body.houders >= 1);

    const eigen = await req(server, 'GET', '/api/bron/heldenboekteksten?campagne=grisburgh', null, beheerder);
    assert.strictEqual(eigen.body.eigen, true, 'de bron biedt zichzelf werk aan');
    const nee = await req(server, 'POST', '/api/bron/heldenboekteksten?campagne=grisburgh', {}, beheerder);
    assert.strictEqual(nee.status, 400);
  });

  it('kopieert ze op verzoek, en haalt de wegwijzer weg', async () => {
    const r = await req(server, 'POST', '/api/bron/heldenboekteksten?campagne=veerhuis', {}, tweede);
    assert.strictEqual(r.status, 200);
    assert.ok(r.body.features >= 1, 'geen enkele feature kreeg tekst');
    assert.ok(r.body.houders >= 1, 'geen enkele kaart kreeg tekst');

    const f = await beet();
    assert.strictEqual(f.desc, BOEKTEKST);
    const m = await req(server, 'GET', '/api/progression?campagne=veerhuis', null, tweede);
    assert.strictEqual(m.body.species.Dhampir.desc, HOUDERTEKST, 'de flavourtekst van het volk kwam niet mee');
  });

  // **Kopiëren schrijft een eigen progressie, en dat mag niets kosten.**
  // Een kale campagne krijgt de SRD-teksten onderweg ingevoegd door
  // `kaleProgressie()`; zodra er een eigen `progression.json` staat loopt die
  // stap niet meer. Zouden die teksten dan wegvallen, dan ben je er mét de
  // knop slechter aan toe dan zonder — precies het soort stille achteruitgang
  // waar deze toets voor is. (De vlag `_geenTekst` valt wél weg, en dat geeft
  // niets: de kaart kiest op `desc ? … : _geenTekstBlok(naam)` en niet op die
  // vlag. Alleen de spreukenkant leest hem.)
  it('verliest de SRD-teksten niet die een kale campagne wél kreeg', async () => {
    const metTekst = async () => {
      const r = await req(server, 'GET', '/api/progression?campagne=veerhuis', null, tweede);
      const uit = new Set();
      for (const [soort, d] of Object.entries(r.body.species || {})) {
        for (const arr of Object.values(d.levels || {})) for (const f of arr) {
          if (String(f.desc || '').trim()) uit.add(`${soort}|${f.name}`);
        }
      }
      return uit;
    };
    const na = await metTekst();
    assert.ok(na.size > 50, `maar ${na.size} features met tekst na de kopie`);
    // Elf · Fey Ancestry staat in de SRD 5.2 en hoort er dus altijd te staan,
    // of de campagne nu een eigen progressie heeft of niet.
    assert.ok([...na].some(k => /^Elf\|Fey Ancestry$/.test(k)),
      'de SRD-tekst bij Elf · Fey Ancestry is met de kopie verdwenen');
  });

  it('vult aan en overschrijft nooit', async () => {
    // Een eigen tekst bij een feature die de bron óók heeft.
    const pad = path.join(DATA_DIR, 'campaigns', 'veerhuis', 'progression.json');
    const prog = JSON.parse(fs.readFileSync(pad, 'utf8'));
    const f = prog.species.Dhampir.levels['1'].find(x => x.name === 'Vampiric Bite');
    f.desc = 'Bij ons bijten ze niet.';
    fs.writeFileSync(pad, JSON.stringify(prog));

    const r = await req(server, 'POST', '/api/bron/heldenboekteksten?campagne=veerhuis', {}, tweede);
    assert.strictEqual(r.status, 200);
    assert.ok(r.body.overgeslagen >= 1, 'er werd niets overgeslagen — dan is er overschreven');
    assert.strictEqual((await beet()).desc, 'Bij ons bijten ze niet.');
  });

  it('is niet voor een speler', async () => {
    const zonder = await req(server, 'POST', '/api/bron/heldenboekteksten?campagne=veerhuis', {});
    assert.ok(zonder.status === 401 || zonder.status === 403, `kreeg ${zonder.status}`);
  });

  it('staat als knop in Instellingen, met wat het betekent erbij', () => {
    const dm = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'dm-panel.js'), 'utf8');
    assert.match(dm, /id="inst-hbteksten"/, 'de knop staat niet in Instellingen');
    assert.match(dm, /_instHbTekstenStand\?\.\(\)/, 'de rij wordt bij het tekenen nooit bijgewerkt');
    // Een knop die boekteksten doorgeeft hoort te zeggen wát hij doorgeeft, en
    // dat het daarna een eigen progressie is — anders mist die campagne stil
    // elke latere verbetering aan de meegeleverde lijst.
    const blok = dm.slice(dm.indexOf('window._instHbTeksten ='), dm.indexOf('window._instSpreukbeelden ='));
    assert.match(blok, /confirm\(/, 'hij kopieert boekteksten zonder te vragen');
    assert.match(blok, /boeken/i, 'de vraag zegt niet waar die teksten vandaan komen');
    assert.match(blok, /eigen progressie/i, 'de vraag zegt niet dat de seed hierna niet meer meekomt');
  });
});
