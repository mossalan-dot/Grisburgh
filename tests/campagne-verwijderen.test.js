const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

// **Een campagne weghalen is het meest destructieve dat deze app kan**: een
// hele wereld, zijn spelers, hun bezit en al hun beelden. Er zat helemaal geen
// knop voor — gevraagd op 20 dec 2026, mét een dubbelcheck.
//
// Vier sloten, en ze worden hier alle vier getoetst:
//  1. alleen de beheerder,
//  2. nooit de beheercampagne zelf,
//  3. de naam moet woordelijk mee — **op de server**, want een confirm in de
//     browser beschermt niet tegen een script of een tweede tabblad,
//  4. het is verplaatsen, niet wissen.
describe('Een campagne weghalen', () => {
  const DATA_DIR = path.join(os.tmpdir(), `grisburgh-weg-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  let server, io, storage, beheerder, andere;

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

  const bestaat = (id) => fs.existsSync(path.join(DATA_DIR, 'campaigns', id));
  const archief = () => (fs.existsSync(path.join(DATA_DIR, 'verwijderd'))
    ? fs.readdirSync(path.join(DATA_DIR, 'verwijderd')) : []);

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    server = mod.server; io = mod.io;
    storage = require('../lib/storage');
    await new Promise(r => server.listen(0, r));
    for (const id of ['veerhuis', 'leemdorp']) {
      storage.createCampaign(id, { appTitle: id });
      fs.writeFileSync(path.join(DATA_DIR, 'campaigns', id, 'dm-state.json'),
        JSON.stringify({ dmPassword: `${id}-wachtwoord`, groups: { g1: { name: 'Groep 1' } } }, null, 2));
    }
    beheerder = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    andere    = (await req('POST', '/api/auth/login', { campagne: 'veerhuis', password: 'veerhuis-wachtwoord' })).cookie;
    assert.ok(beheerder && andere);
  });

  after(async () => {
    await io.close();
    await new Promise(r => server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  it('weigert een DM die geen beheerder is', async () => {
    const r = await req('DELETE', '/api/campaigns/leemdorp?campagne=veerhuis', { bevestig: 'leemdorp' }, andere);
    assert.ok(r.status === 401 || r.status === 403, `een vreemde DM kreeg ${r.status}`);
    assert.ok(bestaat('leemdorp'), 'en de campagne is weg');
  });

  it('weigert zonder de naam, en met de verkeerde naam', async () => {
    for (const body of [{}, { bevestig: '' }, { bevestig: 'Leemdorp' }, { bevestig: 'leemdorp ' }]) {
      const r = await req('DELETE', '/api/campaigns/leemdorp?campagne=grisburgh', body, beheerder);
      assert.strictEqual(r.status, 400, `${JSON.stringify(body)} kwam erdoor`);
    }
    assert.ok(bestaat('leemdorp'), 'en de campagne is weg');
  });

  it('weigert de beheercampagne, hoe je het ook vraagt', async () => {
    const r = await req('DELETE', '/api/campaigns/grisburgh?campagne=grisburgh', { bevestig: 'grisburgh' }, beheerder);
    assert.strictEqual(r.status, 409, 'de beheercampagne kon weg');
    assert.ok(bestaat('grisburgh'), 'en hij is ook echt weg — dan kan niemand er meer bij');
  });

  it('haalt hem weg met de juiste naam, en bewaart de bestanden', async () => {
    const r = await req('DELETE', '/api/campaigns/leemdorp?campagne=grisburgh', { bevestig: 'leemdorp' }, beheerder);
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.ok(!bestaat('leemdorp'), 'hij staat er nog');
    // Verplaatst, niet gewist: de minst destructieve optie die het werk doet.
    const bewaard = archief().filter(n => n.startsWith('leemdorp-'));
    assert.strictEqual(bewaard.length, 1, `verwacht één archiefmap, kreeg ${archief().join(', ')}`);
    assert.ok(fs.readdirSync(path.join(DATA_DIR, 'verwijderd', bewaard[0])).length > 5,
      'de archiefmap is leeg — dan is er wél gewist');
    // En hij telt zijn eigen inhoud, zodat het antwoord kan zeggen wat eraan hing.
    assert.strictEqual(r.body.partys, 1);
  });

  it('is daarna echt weg uit de lijst', async () => {
    const r = await req('GET', '/api/campaigns?campagne=grisburgh', null, beheerder);
    assert.ok(!(r.body.campaigns || []).some(c => c.id === 'leemdorp'), 'hij staat nog in de lijst');
  });

  it('laat de knop weg bij de beheercampagne', () => {
    // Een knop die niets kan doen hoort er niet te staan, ook al weigert de
    // server het ook.
    const dp = fs.readFileSync(path.join(__dirname, '..', 'public/js/dm-panel.js'), 'utf8');
    assert.match(dp, /c\.id === beheerCamp \? '' : `<button[^`]*campagneWeg/,
      'de beheercampagne krijgt ook een weghaalknop');
    // En de bevestiging laat de naam overtypen in plaats van één klik.
    assert.match(dp, /Typ <strong>\$\{esc\(id\)\}<\/strong> om te bevestigen/,
      'er wordt niet om de naam gevraagd');
    assert.match(dp, /disabled = this\.value !== /, 'de knop staat meteen aan');
  });
});
