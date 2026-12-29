// Een speler houdt zijn eigen beurs bij via een verzoek; de DM tekent af.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os   = require('os');
const path = require('path');
const fs   = require('fs');
const { io: ioClient } = require('socket.io-client');

// Huurlingen: een medestander met een dagloon. Het loon gaat bij een lange
// rust uit de beurs; wie niet betaald wordt telt dat, en wil na twee dagen weg —
// maar vertrekken doet hij pas als de DM het zegt.
const DATA_DIR = path.join(os.tmpdir(), `grisburgh-test-huurlingen-${Date.now()}-${Math.random().toString(36).slice(2)}`);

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


const setup = (namen) => {
  const ctx = {};
  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../routes/api', '../routes/auth']) delete require.cache[require.resolve(m)];
    const mod = require('../server');
    ctx.server = mod.server; ctx.io = mod.io;
    await new Promise(r => ctx.server.listen(0, r));
    ctx.dm = (await req(ctx.server, 'POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    const groups = (await req(ctx.server, 'GET', '/api/groups', null, ctx.dm)).body.groups || [];
    const wachtwoord = groups.find(g => g.id === 'groep1')?.password;
    ctx.spelers = [];
    for (const name of namen) {
      const id = (await req(ctx.server, 'POST', '/api/entities/personages', { name, subtype: 'speler', data: { groep: 'groep1' } }, ctx.dm)).body.id;
      const cookie = (await req(ctx.server, 'POST', '/api/auth/player-login', { campagne: 'grisburgh', characterId: id, password: wachtwoord })).cookie;
      ctx.spelers.push({ id, cookie });
    }
  });
  after(async () => {
    await ctx.io.close();
    await new Promise(r => ctx.server.close(r));
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });
  return ctx;
};

describe('Verzoek over je eigen beurs', () => {
  const c = setup(['Anna', 'Bas']);
  const api = (m, p, b, k) => req(c.server, m, '/api' + p, b, k);
  const A = () => c.spelers[0], B = () => c.spelers[1];
  const zet = (fl) => api('PATCH', `/player-currency/${A().id}`, { fl, kn: 0, cl: 0 }, c.dm);
  const beurs = async () => { const m = (await api('GET', `/player-currency/${A().id}`, null, c.dm)).body; return m.fl * 100 + m.kn * 10 + m.cl; };
  const vraag = (deltaCl, x = {}, k = A().cookie) => api('POST', `/characters/${A().id}/beurs-verzoek`, { deltaCl, ...x }, k);
  const open = async (k) => (await api('GET', '/beurs-verzoeken', null, k)).body.verzoeken;
  const besluit = (id, b, x, k = c.dm) => api('POST', `/beurs-verzoek/${id}/${b}`, x || {}, k);

  it('er verandert niets tot de DM goedkeurt, en dan het verschil', async () => {
    await zet(5);
    const r = await vraag(-135, { waarvoor: 'Touw' }); assert.strictEqual(r.status, 201); assert.strictEqual(await beurs(), 500);
    const dm = (await open(c.dm))[0]; assert.deepStrictEqual([dm.waarvoor, dm.beursCl, dm.deltaCl], ['Touw', 500, -135]);
    await zet(4);   // intussen iets gekocht
    assert.strictEqual((await besluit(dm.id, 'approve')).status, 200); assert.strictEqual(await beurs(), 265);
    assert.strictEqual((await open(c.dm)).length, 0); assert.strictEqual((await besluit(dm.id, 'approve')).status, 404, 'één keer goedkeuren is genoeg'); assert.strictEqual(await beurs(), 265);
  });

  it('de DM mag het bedrag bijstellen, maar niet de richting', async () => {
    await zet(5); const id = (await vraag(200)).body.verzoek.id;
    for (const fout of [-50, 0, 'x']) assert.strictEqual((await besluit(id, 'approve', { bedragCl: fout })).status, 400);
    await besluit(id, 'approve', { bedragCl: 50 }); assert.strictEqual(await beurs(), 550);
  });

  it('je belooft hetzelfde geld geen twee keer, en de beurs gaat nooit onder nul', async () => {
    await zet(3); const r = await vraag(-200); assert.strictEqual(r.status, 201);
    assert.strictEqual((await vraag(-200)).status, 409); assert.strictEqual((await vraag(-100)).status, 201);
    await zet(1); assert.strictEqual((await besluit(r.body.verzoek.id, 'approve')).status, 409); assert.strictEqual(await beurs(), 100);
    assert.strictEqual((await open(c.dm)).length, 2, 'een verzoek dat niet lukt blijft liggen');
    for (const v of await open(c.dm)) await besluit(v.id, 'reject', { reden: 'Later' });
  });

  it('een afwijzing ligt met de reden in zijn post', async () => {
    const { berichten } = (await api('GET', '/berichten', null, A().cookie)).body; assert.match(berichten[0].tekst, /Later/); assert.match(berichten[0].tekst, /betalen/); assert.strictEqual(await beurs(), 100);
  });

  it('een ander kan er niet bij, en intrekken kan alleen jij zelf', async () => {
    await zet(5);
    assert.strictEqual((await vraag(-10, {}, B().cookie)).status, 403); assert.strictEqual((await vraag(-10, {}, null)).status, 403);
    for (const fout of [0, 1.5, 'veel', undefined, 1e12]) assert.strictEqual((await vraag(fout)).status, 400);
    const id = (await vraag(-10)).body.verzoek.id;
    assert.strictEqual((await open(B().cookie)).length, 0); assert.strictEqual((await open(A().cookie)).length, 1); assert.strictEqual((await open(null)).length, 0);
    assert.strictEqual((await besluit(id, 'approve', {}, A().cookie)).status, 403); assert.strictEqual((await api('DELETE', `/beurs-verzoek/${id}`, null, B().cookie)).status, 404);
    assert.strictEqual((await api('DELETE', `/beurs-verzoek/${id}`, null, A().cookie)).status, 200); assert.strictEqual((await open(c.dm)).length, 0); assert.strictEqual(await beurs(), 500);
  });

  it('met een gedeelde beurs hoeft er niets gevraagd te worden', async () => {
    await api('PUT', '/party-currency/toggle', { enabled: true, groep: 'groep1' }, c.dm);
    assert.strictEqual((await vraag(-10)).status, 409);
  });
});
