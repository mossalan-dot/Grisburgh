const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

// **Wat een speler zelf bijhoudt op een featurekaart.**
//
// De benefits gingen de ijskast in; wat de speler nodig heeft houdt hij
// voortaan zelf bij: bolletjes, een eigen keuzelijst, een moment waarop het
// terugkomt, een vinkje "verwerkt op mijn blad" en een aantekening.
//
// Dit bestond grotendeels al en niemand vond het. Gemeten op 20 dec 2026 in
// de echte campagne: **122 trait-regels over 11 spelers, 12 met bolletjes,
// nul met een aantekening, nul met een moment** — want je zag het blok alleen
// op een feature die je eerst elders had vastgezet.
describe('De spelerslaag staat op elke featurekaart', () => {
  const rp = lees('public/js/render-progressie.js');
  const app = lees('public/js/app.js');

  it('toont het blok ook als er nog niets is', () => {
    // De regel die het onvindbaar maakte.
    // De opmaak woont in app.js (daar zit `charId` in de closure), de
    // tijdlijn roept hem alleen aan.
    assert.match(app, /prog-detail-bijhouden/, 'het blok heeft geen opmaak meer');
    assert.match(rp, /window\._bijhoudenBlokHtml\?\.\(/, 'de tijdlijn roept het blok niet aan');
    assert.ok(!/if \(!t\) return '';/.test(rp),
      'de uitstap die het blok onvindbaar maakte staat er nog');
  });

  it('maakt de regel pas bij de eerste aanraking', () => {
    // Anders staat er na een avond scrollen een bak vol lege regels.
    assert.match(app, /window\._traitStart = async function/, 'er is geen lui aanmaken');
    assert.match(app, /if \(!t\) return `[\s\S]*?_traitStart/, 'zonder regel staat er geen knop');
  });

  it('houdt het bij de speler — de DM ziet de bibliotheek', () => {
    // **Binnen het blok zoeken, niet in het hele bestand.** `if (!charId)
    // return ''` staat er vaker; een losse bewerking hierop sloeg altijd aan
    // en dat liet de kanarie zien.
    const i = rp.indexOf('window._bijhoudenBlokHtml');
    assert.ok(i > 0, 'het blok wordt niet aangeroepen');
    const rond = rp.slice(Math.max(0, i - 900), i);
    assert.match(rond, /if \(!charId\) return '';/,
      'de DM krijgt bolletjes op een kaart uit de bibliotheek');
  });

  it('biedt de vijf dingen aan die een speler zelf bijhoudt', () => {
    for (const [wat, pat] of [
      ['de bolletjes',   /_traitDotsHtml\(id, max, cur\)/],
      ['het moment',     /_traitMoment\('/],
      ['de keuzelijst',  /_traitOptieErbij\('/],
      ['het vinkje',     /_traitVerwerkt\('/],
      ['de aantekening', /_traitNoteBlokHtml\(id/],
    ]) assert.match(app, pat, `${wat} ontbreekt in het blok`);
  });
});

// **En de bedrading.** Een sanitiser die klopt zegt niets over de route.
describe('Wat de speler bijhoudt en wat de DM terugziet', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-sl-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, dm, traitId;
  const CHAR = 'e_proef_1';

  const req = (method, p, body, cookie) => new Promise((resolve, reject) => {
    const url = new URL(p, `http://localhost:${server.address().port}`);
    const opts = { method, hostname: url.hostname, port: url.port, path: url.pathname + url.search, headers: {} };
    let json;
    if (body) {
      json = JSON.stringify(body);
      opts.headers['Content-Type'] = 'application/json';
      opts.headers['Content-Length'] = Buffer.byteLength(json);
    }
    if (cookie) opts.headers['Cookie'] = cookie;
    const r = http.request(opts, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        const sc = res.headers['set-cookie'];
        let b; try { b = JSON.parse(d); } catch { b = d; }
        resolve({ status: res.statusCode, body: b, cookie: sc ? sc[0].split(';')[0] : cookie });
      });
    });
    r.on('error', reject);
    if (json) r.write(json);
    r.end();
  });

  const trait = () => {
    const d = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'dm-state.json'), 'utf8'));
    return (d.playerTraits?.[CHAR] || []).find(t => t.id === traitId);
  };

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
      JSON.stringify({ dmPassword: 'veerhuis-dm', groups: { g1: { name: 'De Proef' } } }, null, 2));
    fs.writeFileSync(path.join(DATA_DIR, 'campaigns', 'veerhuis', 'entities.json'),
      // `subtype: 'speler'` is wat `_aanwezigeSpelers` zoekt — zonder dat
      // raakt een Long Rest nul personages en toetst deze ronde niets.
      JSON.stringify({ personages: [{ id: CHAR, name: 'Proefridder', subtype: 'speler', data: { groep: 'g1' } }] }, null, 2));
    dm = (await req('POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-dm' })).cookie;
    const r = await req('POST', `/api/player-traits/${CHAR}?campagne=veerhuis`, { name: 'Totem Spirit' }, dm);
    traitId = r.body?.id || r.body?.trait?.id;
    assert.ok(traitId, JSON.stringify(r.body));
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  const patch = (body) => req('PATCH', `/api/player-traits/${CHAR}/${traitId}?campagne=veerhuis`, body, dm);

  it('bewaart een eigen keuzelijst en wat eruit gekozen is', async () => {
    await patch({ opties: ['Bear', 'Eagle', 'Wolf', 'Bear'] });
    assert.deepStrictEqual(trait().opties, ['Bear', 'Eagle', 'Wolf'], 'dubbele blijven staan');
    const r = await patch({ gekozen: ['Eagle'] });
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(trait().gekozen, ['Eagle']);
    assert.ok(!trait().kiesOpen, 'het keuzemoment blijft openstaan terwijl er gekozen is');
  });

  it('weigert een keuze die niet in zijn eigen lijst staat', async () => {
    const r = await patch({ gekozen: ['Draak'] });
    assert.strictEqual(r.status, 409, 'alles mag gekozen worden');
    assert.deepStrictEqual(trait().gekozen, ['Eagle'], 'de oude keuze is weg');
  });

  it('laat er meer kiezen als de speler dat zegt, en niet meer dan dat', async () => {
    await patch({ kiesAantal: 2 });
    const ok = await patch({ gekozen: ['Bear', 'Wolf'] });
    assert.strictEqual(ok.status, 200);
    assert.deepStrictEqual(trait().gekozen, ['Bear', 'Wolf']);
    const teveel = await patch({ gekozen: ['Bear', 'Wolf', 'Eagle'] });
    assert.strictEqual(teveel.status, 409, 'er mag er één te veel gekozen worden');
  });

  it('houdt het moment open zolang er te weinig gekozen is', async () => {
    await patch({ gekozen: ['Bear'] });
    assert.ok(trait().kiesOpen, 'bij één van de twee staat het moment al dicht');
  });

  // **Het vinkje en het moment horen bij elkaar.** Aangevinkt betekent "ik heb
  // dit op mijn blad gezet". Staat er een moment bij, dan klopt dat na dat
  // moment niet meer en valt het vinkje om.
  it('laat het vinkje omvallen op het moment dat het terugkomt', async () => {
    await patch({ gekozen: ['Bear', 'Wolf'], terug: 'lang', verwerkt: true });
    assert.strictEqual(trait().verwerkt, true);
    const r = await req('POST', '/api/party/long-rest?campagne=veerhuis', {}, dm);
    assert.strictEqual(r.status, 200, JSON.stringify(r.body).slice(0, 200));
    assert.ok(r.body?.spelers > 0, 'de rust raakte niemand — dan toetst dit niets');
    assert.strictEqual(trait().verwerkt, false, 'het vinkje bleef staan na een Long Rest');
    assert.ok(trait().kiesOpen, 'de keuze ging niet weer open');
  });

  it('laat een eenmalig vinkje juist staan', async () => {
    await patch({ terug: '', verwerkt: true });
    assert.ok(!trait().terug, 'het moment bleef staan');
    await req('POST', '/api/party/long-rest?campagne=veerhuis', {}, dm);
    assert.strictEqual(trait().verwerkt, true, 'een eenmalig vinkje valt toch om');
  });

  it('vertelt de DM wie deze feature bijhoudt', async () => {
    await patch({ note: 'Bij Bear denk ik aan oom Wander.' });
    const r = await req('GET', '/api/features/wie?naam=Totem%20Spirit&campagne=veerhuis', null, dm);
    assert.strictEqual(r.status, 200);
    const p = (r.body.spelers || [])[0];
    assert.ok(p, 'niemand gevonden terwijl er een regel staat');
    assert.strictEqual(p.naam, 'Proefridder');
    assert.strictEqual(p.groep, 'De Proef');
    assert.deepStrictEqual(p.gekozen, ['Bear', 'Wolf']);
    assert.match(p.note, /oom Wander/, 'de aantekening gaat niet mee');
  });

  it('houdt die vraag bij de DM', async () => {
    const r = await req('GET', '/api/features/wie?naam=Totem%20Spirit&campagne=veerhuis', null, null);
    assert.ok(r.status === 401 || r.status === 403, `een bezoeker kreeg ${r.status}`);
  });
});
