// **"Een feature kan een bestaande feature versterken, waarbij het aantal
// uses toeneemt"** en **"vaak kun je iets wijzigen op een nieuw behaald
// level — niet gekoppeld aan een benefit, maar wel belangrijk in de
// level-upmodule".**
//
// Allebei zijn het hetzelfde: er gebeurt iets op level N aan een feature die
// je al hebt. Sinds een benefit en een option een eigen `level` dragen, is
// dat vast te leggen — maar het moest ook ergens vandaan komen bij het
// levelen, en een teller mocht niet verdubbelen.
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-groeit-test');

const W = path.join(__dirname, '..');
const lees = (p) => fs.readFileSync(path.join(W, p), 'utf8');

describe('Wat op dít level pas aangaat, staat in de level-up', () => {
  const rp = () => lees('public/js/render-progressie.js');

  it('leest de benefits van een feature die je al had', () => {
    assert.match(rp(), /const opLevelBij = \(lijst, doelLevel, label\) => \{/,
      'er wordt niet naar benefits met een eigen level gekeken');
    assert.match(rp(), /\.filter\(d => Number\(d\?\.level\) === doelLevel\)/,
      'hij pakt alles in plaats van alleen dit level');
  });

  it('zet het bij "wat verandert" en niet bij "dit krijg je"', () => {
    // Je hád die feature al; onder *dit krijg je* zou hij een tweede keer
    // als nieuw voelen.
    assert.match(rp(), /verandert\.push\(\{ naam, html: _md\(zin\), soort: 'verandert' \}\)/);
    assert.match(rp(), /if \(verandert\.some\(x => x\.naam === naam\)\) continue;/,
      'dezelfde regel kan er twee keer in');
  });

  it('kijkt ook naar je species, op je personagelevel', () => {
    // Een Elven Lineage geeft zijn spreuk op 3 en 5, ook als je dat level in
    // je tweede class haalde.
    assert.match(rp(), /for \(const arr of Object\.values\(species\.data\.levels \|\| \{\}\)\) opLevelBij\(arr, totaal, species\.key\);/);
  });
});

describe('Een sterker wordende teller verdubbelt niet', () => {
  let server, io2, dmCookie;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../lib/media-usage', '../routes/api', '../routes/auth']) {
      delete require.cache[require.resolve(m)];
    }
    const mod = require('../server'); server = mod.server; io2 = mod.io;
    await new Promise(r => server.listen(0, r));
    dmCookie = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
  });

  after(async () => {
    await io2.close();
    await new Promise(r => server.close(r));
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  });

  function req(method, p, body, cookie) {
    return new Promise((resolve, reject) => {
      const data = body ? JSON.stringify(body) : null;
      const r = http.request({ port: server.address().port, path: p, method,
        headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}) } }, (res) => {
        let buf = '';
        res.on('data', d => { buf += d; });
        res.on('end', () => {
          let uit = null; try { uit = JSON.parse(buf); } catch {}
          resolve({ status: res.statusCode, body: uit, cookie: res.headers['set-cookie']?.[0]?.split(';')[0] });
        });
      });
      r.on('error', reject);
      if (data) r.write(data);
      r.end();
    });
  }

  it('stelt dezelfde naam bij in plaats van een tweede rij te maken', async () => {
    const pad = '/api/player-trackers/e_proef';
    const een = await req('POST', pad, { name: 'Channel Divinity', max: 2, terug: 'kort' }, dmCookie);
    assert.strictEqual(een.status, 200);
    // Eén verbruikt, zoals aan tafel.
    await req('PATCH', `${pad}/${een.body.id}`, { current: 1 }, dmCookie);

    const twee = await req('POST', pad, { name: 'Channel Divinity', max: 3, terug: 'kort' }, dmCookie);
    assert.strictEqual(twee.status, 200);
    assert.strictEqual(twee.body.id, een.body.id, 'er is een tweede rij bolletjes bijgekomen');
    assert.strictEqual(twee.body.max, 3, 'het maximum is niet meegegroeid');
    assert.strictEqual(twee.body.current, 1, 'wat verbruikt was is kwijtgeraakt');

    const lijst = await req('GET', pad, null, dmCookie);
    const rijen = (lijst.body?.trackers || lijst.body || [])
      .filter(t => t.name === 'Channel Divinity');
    assert.strictEqual(rijen.length, 1, `${rijen.length} rijen met dezelfde naam`);
  });
});
