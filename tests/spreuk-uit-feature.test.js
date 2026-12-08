// **Een spreuk die je feature je geeft, hoort in je boek.**
//
// Hij stond bij je kenmerken als zin — "de spreuk Misty Step" — en daarmee
// moest je hem met de hand toevoegen; als speler zelfs via een verzoek aan de
// DM, terwijl je feature hem je gewoon gaf. Gemeten op 8 dec 2026: 218
// spreuk-benefits in de campagne, waarvan 213 op feats (Magic Initiate, Fey
// Touched en hun soortgenoten).
//
// En als hij er eenmaal in staat: waar komt hij vandaan? Dat is aan tafel de
// vraag — "waarom staat die in jouw boek, en waarom kost hij je geen slot?"
const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const http = require('http');

const W = path.join(__dirname, '..');
const lees = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const kaal = (s) => s.split('\n').filter(r => !/^\s*(\/\/|\*|\/\*)/.test(r)).join('\n');

describe('Een spreuk-benefit is geen kenmerk maar een boekregel', () => {
  it('komt apart uit het voorstel, net als een teller', async () => {
    const G = await import('../public/js/geeft.js');
    const r = G.voorstelVoorBlad(
      [{ soort: 'spreuk', naam: 'Misty Step', cast: 'int', voorwaarden: ['geenslot'] },
       { soort: 'hp', bedrag: 2 }], {}, 'Fey Touched');
    assert.strictEqual(r.spreuken.length, 1, 'de spreuk zit niet in een eigen bak');
    assert.strictEqual(r.spreuken[0].naam, 'Misty Step');
    assert.strictEqual(r.spreuken[0].bron, 'Fey Touched', 'de herkomst gaat niet mee');
    assert.deepStrictEqual(r.spreuken[0].voorwaarden, ['geenslot']);
    assert.ok(!r.bijKenmerk.some(x => /Misty Step/.test(x)),
      'hij staat nog steeds óók bij de kenmerken — dan voeg je hem twee keer toe');
  });

  it('wordt in het voorstelvenster als eigen kopje getoond', () => {
    const rp = kaal(lees('public/js/render-progressie.js'));
    assert.match(rp, /In je spreukenboek/, 'het voorstel noemt de spreuken niet');
    assert.match(rp, /_spreukWachtrij/, 'er is geen wachtrij voor de spreuken');
  });

  it('zoekt de index op in plaats van hem te raden', () => {
    // Een benefit draagt alleen een naam; het boek wil weten wélke spreuk.
    const rp = kaal(lees('public/js/render-progressie.js'));
    const a = rp.indexOf('async geeftToepassen(charId)');
    const blok = rp.slice(a, a + 1800);
    assert.match(blok, /window\.spreuken\?\.alle\?\.\(\)/, 'de bibliotheek wordt niet geraadpleegd');
    assert.match(blok, /if \(!bron\?\.index\) continue;/,
      'een naam die de bibliotheek niet kent wordt alsnog toegevoegd');
  });

  it('toont de herkomst in het spreukenboek', () => {
    const app = kaal(lees('public/js/app.js'));
    assert.match(app, /sb-badge--bron/, 'er is geen merkteken voor de herkomst');
    assert.match(app, /_SB_VW_LABEL\[v\] \|\| v/, 'de voorwaarden krijgen geen leesbaar label');
    // De labels komen uit geeft.js en staan niet nog eens in app.js.
    assert.match(app, /import \{ keuzeWoord, SPREUK_VOORWAARDEN \}/,
      'de lijst met voorwaarden is overgetypt in plaats van geïmporteerd');
  });
});

describe('De route legt de herkomst vast', () => {
  const DATA_DIR = path.join(os.tmpdir(), 'grisburgh-spreukbron-test');
  let server, io2, dm, held, gid;

  before(async () => {
    process.env.GRISBURGH_DATA_DIR = DATA_DIR;
    if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
    for (const m of ['../server', '../lib/storage', '../lib/media-usage', '../routes/api', '../routes/auth']) {
      delete require.cache[require.resolve(m)];
    }
    const mod = require('../server'); server = mod.server; io2 = mod.io;
    await new Promise(r => server.listen(0, r));
    dm = (await req('POST', '/api/auth/login', { campagne: 'grisburgh', password: 'grisburgh-dm' })).cookie;
    await req('POST', '/api/groups', { name: 'De Tafel', password: 'tafel' }, dm);
    gid = (await req('GET', '/api/groups', null, dm)).body.groups.find(g => g.name === 'De Tafel').id;
    held = (await req('POST', '/api/entities/personages',
      { name: 'Wilmer', subtype: 'speler', data: { groep: gid } }, dm)).body.id;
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

  it('bewaart bron, cast en voorwaarden bij de spreuk', async () => {
    const r = await req('POST', `/api/player-spells/${held}`, {
      index: 'misty-step', name: 'Misty Step', level: 2, school: 'Conjuration',
      bron: 'Fey Touched', cast: 'int', voorwaarden: ['geenslot', 'geenslot'],
    }, dm);
    assert.strictEqual(r.status, 200);
    const boek = await req('GET', `/api/player-spells/${held}`, null, dm);
    const sp = (boek.body || []).find(x => x.index === 'misty-step');
    assert.ok(sp, 'de spreuk staat niet in het boek');
    assert.strictEqual(sp.bron, 'Fey Touched', 'de herkomst is niet bewaard');
    assert.strictEqual(sp.cast, 'int');
    assert.deepStrictEqual(sp.voorwaarden, ['geenslot'], 'een dubbele voorwaarde wordt niet ontdubbeld');
  });

  // **De tekst komt als array binnen.** Het spreukenboek doet `.split('\n')`
  // en viel om met "rawDesc.split is not a function" — gemeten op productie,
  // met precies de vorm die het nieuwe pad stuurt: het ruwe spreukobject uit
  // de bibliotheek. Bij het zelf opzoeken viel het nooit op, want die kiezer
  // plakte de alinea's al aan elkaar.
  it('maakt van een tekst in alinea\'s één string', async () => {
    await req('POST', `/api/player-spells/${held}`, {
      index: 'fireball', name: 'Fireball', level: 3, school: { name: 'Evocation' },
      desc: ['Een bol van vuur.', 'Tweede alinea.'],
      higher_level: ['Per slotniveau erboven 1d6 extra.'],
      bron: 'Magic Initiate',
    }, dm);
    const boek = await req('GET', `/api/player-spells/${held}`, null, dm);
    const sp = (boek.body || []).find(x => x.index === 'fireball');
    assert.strictEqual(typeof sp.desc, 'string', 'de tekst blijft een array — het boek valt erop om');
    assert.match(sp.desc, /Een bol van vuur\.\nTweede alinea\./, 'de alinea\'s zijn niet samengevoegd');
    assert.strictEqual(sp.higher_level, 'Per slotniveau erboven 1d6 extra.',
      'At Higher Levels wordt weggegooid');
    assert.strictEqual(sp.school, 'Evocation', 'de school blijft een object');
  });

  it('laat een spreuk die je zelf uitzocht zonder herkomst', async () => {
    await req('POST', `/api/player-spells/${held}`,
      { index: 'shield', name: 'Shield', level: 1, school: 'Abjuration' }, dm);
    const boek = await req('GET', `/api/player-spells/${held}`, null, dm);
    const sp = (boek.body || []).find(x => x.index === 'shield');
    assert.ok(sp, 'de spreuk staat niet in het boek');
    assert.strictEqual(sp.bron, undefined,
      'er staat een lege herkomst op — dan toont het boek een merkteken zonder inhoud');
  });
});
